import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import jwt from "jsonwebtoken";
import axios from "axios";
import { ethers } from "ethers";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key";

import { authUser } from "../middleware/auth.middleware.js";
import redisClient from "../Services/redis.service.js";
import userModel from "../models/user.model.js";
import projectModel from "../models/project.model.js";
import projectService from "../Services/project.service.js";
import {
  googleLoginController,
  metamaskNonceController,
  metamaskLoginController,
  awardXp
} from "../controllers/user.controller.js";
import { writeTreeToDisk, sanitizeTreeKey } from "../controllers/project.controller.js";
import { executeSandboxedCode } from "../Services/execution.service.js";
import projectRoutes, { imageUploadFileFilter } from "../routes/project.routes.js";
import aiRoutes from "../routes/ai.routes.js";
import { authenticateSocket } from "../server.js";

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    cookiesCleared: [],
    cookiesSet: [],
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    send(payload) {
      this.body = payload;
      return this;
    },
    clearCookie(name) {
      this.cookiesCleared.push(name);
      return this;
    },
    cookie(name, value, options) {
      this.cookiesSet.push({ name, value, options });
      return this;
    }
  };
  return res;
};

test("authUser rejects missing token and never calls next", async () => {
  const req = { cookies: {}, headers: {} };
  const res = createMockRes();
  let nextCalled = false;

  await authUser(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("authUser stops execution on blacklisted token and does not call next", async (t) => {
  const token = jwt.sign({ email: "a@test.com", id: "507f1f77bcf86cd799439011" }, process.env.JWT_SECRET);
  t.mock.method(redisClient, "get", async () => "logout");

  const req = { cookies: {}, headers: { authorization: `Bearer ${token}` } };
  const res = createMockRes();
  let nextCalled = false;

  await authUser(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
  assert.deepEqual(res.cookiesCleared, ["token"]);
});

test("authUser allows valid non-blacklisted token", async (t) => {
  const token = jwt.sign({ email: "a@test.com", id: "507f1f77bcf86cd799439011" }, process.env.JWT_SECRET);
  t.mock.method(redisClient, "get", async () => null);

  const req = { cookies: {}, headers: { authorization: `Bearer ${token}` } };
  const res = createMockRes();
  let nextCalled = false;

  await authUser(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.user.email, "a@test.com");
});

test("protected routes attach authUser middleware", () => {
  const getRouteHandlers = (router, routePath) => {
    const layer = router.stack.find((l) => l.route && l.route.path === routePath);
    assert.ok(layer, `Route ${routePath} should exist`);
    return layer.route.stack.map((s) => s.handle);
  };

  assert.ok(getRouteHandlers(projectRoutes, "/execute").includes(authUser));
  assert.ok(getRouteHandlers(projectRoutes, "/ai-fix").includes(authUser));
  assert.ok(getRouteHandlers(aiRoutes, "/get-result").includes(authUser));
});

test("googleLoginController rejects raw email without token", async () => {
  const req = { body: { email: "victim@example.com" } };
  const res = createMockRes();

  await googleLoginController(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, "Google token is required");
});

test("googleLoginController rejects unverified Google token", async (t) => {
  t.mock.method(axios, "get", async () => ({
    data: { email: "victim@example.com", email_verified: false }
  }));

  const req = { body: { idToken: "fake-id-token" } };
  const res = createMockRes();

  await googleLoginController(req, res);

  assert.equal(res.statusCode, 401);
});

test("googleLoginController issues JWT only after verified Google token", async (t) => {
  t.mock.method(axios, "get", async () => ({
    data: { email: "verified@example.com", email_verified: "true" }
  }));
  t.mock.method(userModel, "findOne", async () => ({
    _id: "507f1f77bcf86cd799439011",
    email: "verified@example.com",
    generateJWT() {
      return "signed-jwt-token";
    },
    toObject() {
      return { _id: this._id, email: this.email, password: "secret" };
    }
  }));

  const req = { body: { idToken: "valid-id-token" } };
  const res = createMockRes();

  await googleLoginController(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.token, "signed-jwt-token");
  assert.equal(res.body.user.password, undefined);
});

test("metamaskLoginController enforces single-use nonce and blocks signature replay", async (t) => {
  const wallet = ethers.Wallet.createRandom();
  const store = new Map();

  t.mock.method(redisClient, "set", async (key, val) => {
    store.set(key, val);
    return "OK";
  });
  t.mock.method(redisClient, "get", async (key) => store.get(key) ?? null);
  t.mock.method(redisClient, "del", async (key) => {
    store.delete(key);
    return 1;
  });
  t.mock.method(userModel, "findOne", async () => ({
    _id: "507f1f77bcf86cd799439012",
    email: `${wallet.address.toLowerCase()}@velora.web3`,
    generateJWT() {
      return "web3-jwt";
    },
    toObject() {
      return { _id: this._id, email: this.email };
    }
  }));

  const nonceReq = { query: { address: wallet.address } };
  const nonceRes = createMockRes();
  await metamaskNonceController(nonceReq, nonceRes);

  assert.equal(nonceRes.statusCode, 200);
  assert.ok(nonceRes.body.nonce);

  const signature = await wallet.signMessage(nonceRes.body.message);

  // First login succeeds
  const loginRes1 = createMockRes();
  await metamaskLoginController({ body: { address: wallet.address, signature } }, loginRes1);
  assert.equal(loginRes1.statusCode, 200);
  assert.equal(loginRes1.body.token, "web3-jwt");

  // Replaying the same signature fails because nonce was consumed
  const loginRes2 = createMockRes();
  await metamaskLoginController({ body: { address: wallet.address, signature } }, loginRes2);
  assert.equal(loginRes2.statusCode, 401);
});

test("project.service enforces membership on addUserToProject, getProjectById, and updateFileTree", async (t) => {
  const ownerId = "507f1f77bcf86cd799439011";
  const outsiderId = "507f1f77bcf86cd799439099";
  const projectId = "507f1f77bcf86cd799439022";
  const candidateId = "507f1f77bcf86cd799439033";

  t.mock.method(projectModel, "findById", () => {
    const doc = {
      _id: projectId,
      users: [ownerId]
    };
    return {
      populate() {
        return Promise.resolve(doc);
      },
      then(resolve, reject) {
        return Promise.resolve(doc).then(resolve, reject);
      }
    };
  });

  await assert.rejects(
    () => projectService.addUserToProject({ projectId, users: [candidateId], userId: outsiderId }),
    /does not belong/
  );
  await assert.rejects(
    () => projectService.getProjectById({ projectId, userId: outsiderId }),
    /does not belong/
  );
  await assert.rejects(
    () => projectService.updateFileTree({ projectId, fileTree: {}, userId: outsiderId }),
    /does not belong/
  );
});

test("authenticateSocket rejects non-member and allows project member", async (t) => {
  const memberId = "507f1f77bcf86cd799439011";
  const outsiderId = "507f1f77bcf86cd799439099";
  const projectId = "507f1f77bcf86cd799439022";

  t.mock.method(redisClient, "get", async () => null);
  t.mock.method(projectModel, "findById", async () => ({
    _id: projectId,
    users: [memberId]
  }));

  const outsiderToken = jwt.sign({ email: "out@test.com", id: outsiderId }, process.env.JWT_SECRET);
  const outsiderSocket = {
    handshake: { auth: { token: outsiderToken }, query: { projectId } }
  };
  let outsiderErr = null;
  await authenticateSocket(outsiderSocket, (err) => {
    outsiderErr = err;
  });
  assert.match(outsiderErr?.message || "", /Not a project member/);

  const memberToken = jwt.sign({ email: "mem@test.com", id: memberId }, process.env.JWT_SECRET);
  const memberSocket = {
    handshake: { auth: { token: memberToken }, query: { projectId } }
  };
  let memberErr = null;
  await authenticateSocket(memberSocket, (err) => {
    memberErr = err;
  });
  assert.equal(memberErr, undefined);
  assert.ok(memberSocket.project);
});

test("writeTreeToDisk blocks path traversal and writes valid files inside rootDir", async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "velora-test-"));
  try {
    assert.throws(() => sanitizeTreeKey("../vl_pwned.txt"), /Invalid file or directory name/);
    assert.throws(() => sanitizeTreeKey("a/b.txt"), /Invalid file or directory name/);

    await assert.rejects(
      () =>
        writeTreeToDisk(
          { "../vl_pwned.txt": { file: { contents: "pwned" } } },
          tempRoot,
          tempRoot
        ),
      /Invalid file or directory name/
    );

    await writeTreeToDisk(
      {
        src: {
          directory: {
            "index.js": { file: { contents: "console.log('ok');" } }
          }
        }
      },
      tempRoot,
      tempRoot
    );

    const written = await fs.readFile(path.join(tempRoot, "src", "index.js"), "utf8");
    assert.equal(written, "console.log('ok');");
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test("imageUploadFileFilter rejects unsafe files and accepts allowed images", () => {
  const check = (originalname, mimetype) =>
    new Promise((resolve) => {
      imageUploadFileFilter({}, { originalname, mimetype }, (err, accepted) => {
        resolve({ err, accepted });
      });
    });

  return Promise.all([
    check("payload.html", "text/html").then(({ err }) => assert.ok(err)),
    check("payload.svg", "image/svg+xml").then(({ err }) => assert.ok(err)),
    check("payload.js", "application/javascript").then(({ err }) => assert.ok(err)),
    check("avatar.png", "image/png").then(({ err, accepted }) => {
      assert.equal(err, null);
      assert.equal(accepted, true);
    })
  ]);
});

test("executeSandboxedCode uses Piston API and respects disabled flag", async (t) => {
  process.env.CODE_EXECUTION_ENABLED = "false";
  const disabledResult = await executeSandboxedCode({ language: "javascript", code: "console.log(1)" });
  assert.match(disabledResult.error, /disabled/i);

  delete process.env.CODE_EXECUTION_ENABLED;
  t.mock.method(axios, "post", async () => ({
    data: { run: { stdout: "42\n", stderr: "", code: 0 } }
  }));

  const okResult = await executeSandboxedCode({ language: "javascript", code: "console.log(42)" });
  assert.equal(okResult.output, "42\n");
  assert.equal(okResult.error, undefined);
});

test("awardXp validates canonical problem, requires passing proofs, and ignores client difficulty", async (t) => {
  const unknownRes = createMockRes();
  await awardXp({ body: { problemTitle: "NonExistent Problem 999", difficulty: "Hard" }, user: { email: "a@velora.web3" } }, unknownRes);
  assert.equal(unknownRes.statusCode, 400);

  let savedXp = 0;
  t.mock.method(userModel, "findOne", async () => ({
    _id: "507f1f77bcf86cd799439011",
    email: "a@velora.web3",
    xp: 0,
    solvedProblems: [],
    async save() {
      savedXp = this.xp;
    }
  }));

  // Missing proof in Redis -> 403
  t.mock.method(redisClient, "smembers", async () => ["0"]);
  const unverifiedRes = createMockRes();
  await awardXp(
    { body: { problemTitle: "Two Sum", difficulty: "Hard" }, user: { email: "a@velora.web3" }, app: { get: () => null } },
    unverifiedRes
  );
  assert.equal(unverifiedRes.statusCode, 403);

  // All 3 Two Sum test cases verified -> awards Easy (10 XP), ignoring spoofed "Hard"
  t.mock.method(redisClient, "smembers", async () => ["0", "1", "2"]);
  t.mock.method(redisClient, "del", async () => 1);
  const verifiedRes = createMockRes();
  await awardXp(
    { body: { problemTitle: "Two Sum", difficulty: "Hard" }, user: { email: "a@velora.web3" }, app: { get: () => null } },
    verifiedRes
  );
  assert.equal(verifiedRes.statusCode, 200);
  assert.equal(verifiedRes.body.xpAdded, 10);
  assert.equal(savedXp, 10);
});
