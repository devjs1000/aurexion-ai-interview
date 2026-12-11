import mongoose, { Schema, SchemaTypes, model } from "mongoose";

const postSchema = new Schema({
  title: String,
  authorId: SchemaTypes.ObjectId,
  tags: [String],
  views: Number,
  likes: Number,
  status: { type: String, enum: ["draft", "published"] },
  createdAt: Date,
});

// Supports the $match on status + createdAt used by all three pipelines.
postSchema.index({ status: 1, createdAt: -1 });

export const Post = model("Post", postSchema);

// Pipeline 1: for each tag, count published posts using it. Top 10 by count.
export const topTagsPipeline = [
  { $match: { status: "published" } },
  // A post has many tags: unwind so we group per tag, not per tags-array.
  { $unwind: "$tags" },
  { $group: { _id: "$tags", postCount: { $sum: 1 } } },
  { $sort: { postCount: -1, _id: 1 } }, // tie-break by tag name for stable output
  { $limit: 10 },
  { $project: { _id: 0, tag: "$_id", postCount: 1 } },
];

// Pipeline 2: authors whose published posts have AVERAGE like/view ratio > 0.05.
// Average per author first, then filter (not filter each post).
export const engagedAuthorsPipeline = [
  // Skip posts with 0/missing views to avoid division by zero.
  { $match: { status: "published", views: { $gt: 0 } } },
  {
    $group: {
      _id: "$authorId",
      avgLikeToViewRatio: {
        $avg: { $divide: [{ $ifNull: ["$likes", 0] }, "$views"] },
      },
      postCount: { $sum: 1 },
    },
  },
  { $match: { avgLikeToViewRatio: { $gt: 0.05 } } },
  { $sort: { avgLikeToViewRatio: -1 } },
  { $project: { _id: 0, authorId: "$_id", avgLikeToViewRatio: 1, postCount: 1 } },
];

// Pipeline 3: published posts grouped by month, total views per month, last 6 months
// (current month + 5 previous). Built as a function so "now" is evaluated per call.
export const monthlyViewsPipeline = (now = new Date()) => {
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  return [
    { $match: { status: "published", createdAt: { $gte: since } } },
    {
      $group: {
        _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
        totalViews: { $sum: { $ifNull: ["$views", 0] } },
        postCount: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
    {
      $project: {
        _id: 0,
        year: "$_id.year",
        month: "$_id.month",
        totalViews: 1,
        postCount: 1,
      },
    },
  ];
};

export const getTopTags = () => Post.aggregate(topTagsPipeline);
export const getEngagedAuthors = () => Post.aggregate(engagedAuthorsPipeline);
export const getMonthlyViews = (now) => Post.aggregate(monthlyViewsPipeline(now));

// Run directly: MONGO_URI=mongodb://localhost:27017/blog node index.js
if (import.meta.url === `file://${process.argv[1]}`) {
  await mongoose.connect(process.env.MONGO_URI ?? "mongodb://localhost:27017/blog");
  try {
    console.log("Top tags:", await getTopTags());
    console.log("Engaged authors:", await getEngagedAuthors());
    console.log("Monthly views:", await getMonthlyViews());
  } finally {
    await mongoose.disconnect();
  }
}
