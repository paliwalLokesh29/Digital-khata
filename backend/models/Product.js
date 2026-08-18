const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    // ==========================================
    // PRODUCT KIS SHOPKEEPER KA HAI
    // ==========================================

    shopkeeper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shopkeeper",
      required: true,
      index: true,
    },

    // ==========================================
    // PRODUCT DETAILS
    // ==========================================

    // Product ka naam
    name: {
      type: String,
      required: true,
      trim: true,
    },

    // Product ki category
    category: {
      type: String,
      default: "General",
      trim: true,
    },

    // Ek item ki selling price
    price: {
      type: Number,
      required: true,
      min: 0,
    },

    // Shop mein kitna stock available hai
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    // Optional unit
    unit: {
      type: String,
      default: "piece",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model(
  "Product",
  productSchema
);

module.exports = Product;