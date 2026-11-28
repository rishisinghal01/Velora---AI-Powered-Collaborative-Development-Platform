import Redis from "ioredis";

const redisClient = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD,
  lazyConnect: process.env.NODE_ENV === "test"
});

redisClient.on("connect", () => {
  console.log("Connected to Redis");
});

redisClient.on("error", (err) => {
  if (process.env.NODE_ENV !== "test") {
    console.error("Redis error:", err.message);
  }
});

export default redisClient;
