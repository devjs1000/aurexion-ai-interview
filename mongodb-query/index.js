import { Schema, SchemaTypes, model } from "mongoose";

const posts = new Schema({
  title: String,
  authorId: SchemaTypes.ObjectId,
  tags: [String],
  views: Number,
  likes: Number,
  status: { type: String, enum: ["draft", "published"] },
  createdAt: Date,
});

export const Post = model("Post", posts);

// Tasks
// - Pipeline 1: For each tag, count how many published posts use it. Return top 10 tags by post count.
// - Pipeline 2: Find authors whose published posts have an average like-to-view ratio above 0.05.
// - Pipeline 3: Group published posts by month (createdAt) and return total views per month, last 6 months.
const query1 = Post.aggregate([
  {
    $match: {
      status: "published",
    },
  },
  {
    $group: {
      _id: "$tags",
      count: {
        $sum: 1,
      },
    },
  },
  {
    $sort: {
      count: -1,
    },
  },
  {
    $limit: 10,
  },
]);

const query2 = Post.aggregate([
  {
    $match: {
      status: "published",
      views: {
        $ne: 0,
      },
    },
  },
  {
    $addFields: {
      ratio: {
        $divide: ["$likes", "$views"],
      },
    },
  },
  {
    $match: {
      ratio: {
        $gte: 0.05,
      },
    },
  },
  {
    $group: {
      _id: "$authorId",
    },
  },
  {
    $sort: {
      count: -1,
    },
  },
  {
    $limit: 10,
  },
]);

const query3 = Post.aggregate([
  {
    $match: {
      createdAt: {
        $gte: new Date().setDate(new Date().getDate() - 6),
      },
    },
  },
]);
