import mongoose from 'mongoose';
async function run() {
  await mongoose.connect("mongodb://0.0.0.0/devin");
  const db = mongoose.connection.db;
  const projects = await db.collection("/projects").find().sort({_id: -1}).limit(1).toArray();
  const msgs = projects[0].messages || [];
  if (msgs.length > 0) {
    console.log("Last msg sender:", msgs[msgs.length - 1].sender);
    console.log("Last msg preview:", JSON.stringify(msgs[msgs.length - 1]).substring(0, 300));
  }
  mongoose.connection.close();
}
run();
