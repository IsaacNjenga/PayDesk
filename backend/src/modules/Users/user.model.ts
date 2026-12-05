import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    firstname: { type: String, trim: true, default: "" },
    lastname: { type: String, trim: true, default: "" },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      required: true,
      unique: true,
    },

    businessName: { type: String, trim: true, default: "" },

    password: {
      type: String,
      required: true,
      select: false,
    },

    avatar: { type: String, default: null },

    role: {
      type: String,
      enum: ["SUPER_ADMIN", "MERCHANT", "AUDIT"],
      required: true,
      default: "MERCHANT",
    },

    isActivated: { type: Boolean, default: false },

    refreshToken: {
      type: String,
      default: null,
      select: false,
    },
  },
  {
    collection: "users",
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

UserSchema.index({ role: 1 });
UserSchema.index({ isActivated: 1 });

export const UserModel = mongoose.model("User", UserSchema);
