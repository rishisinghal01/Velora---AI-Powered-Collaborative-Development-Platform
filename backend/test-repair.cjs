const { jsonrepair } = require('jsonrepair');
const badJson = `{
  "text": "Hello",
  "fileTree": {
    "package.json": {
      "file": {
        "contents": "{\n  "name": "backend",\n  "version": "1.0.0"\n}"
      }
    }
  }
}`;
try {
  const goodJson = jsonrepair(badJson);
  console.log("Success:", JSON.parse(goodJson).fileTree["package.json"].file.contents);
} catch (e) {
  console.log("Fail:", e);
}
