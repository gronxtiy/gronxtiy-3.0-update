const mongoose = require("mongoose");

const WorkerUserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: "",
    },

    avatar: {
      type: String,
      default: "",
    },
  },
  {
    collection: "users",
    strict: false,
  }
);

module.exports =
  mongoose.models.WorkerUser ||
  mongoose.model("WorkerUser", WorkerUserSchema, "users");
