const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    // ==========================================
    // CUSTOMER KIS SHOPKEEPER KA HAI
    // ==========================================

    shopkeeper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shopkeeper",
      required: true,
      index: true,
    },

    // ==========================================
    // CUSTOMER DETAILS
    // ==========================================

    name: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    balance: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Customer = mongoose.model(
  "Customer",
  customerSchema
);

module.exports = Customer;