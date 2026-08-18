const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");

const Shopkeeper = require("../models/Shopkeeper");

const router = express.Router();

// ==========================================
// EMAIL SETUP
// ==========================================

const transporter = nodemailer.createTransport({
  service: "gmail",

  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ==========================================
// GENERATE 6 DIGIT OTP
// ==========================================

const generateOTP = () => {
  return Math.floor(
    100000 + Math.random() * 900000
  ).toString();
};

// ==========================================
// REGISTER SHOPKEEPER
// ==========================================

router.post("/register", async (req, res) => {
  try {
    const {
      shopName,
      ownerName,
      email,
      password,
    } = req.body;

    // ======================================
    // VALIDATION
    // ======================================

    if (
      !shopName ||
      !ownerName ||
      !email ||
      !password
    ) {
      return res.status(400).json({
        message:
          "Shop name, owner name, email and password are required.",
      });
    }

    const cleanEmail =
      email.trim().toLowerCase();

    // Basic email validation

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        message:
          "Please enter a valid email address.",
      });
    }

    // Password minimum 6 characters

    if (password.length < 6) {
      return res.status(400).json({
        message:
          "Password must contain at least 6 characters.",
      });
    }

    // ======================================
    // CHECK EXISTING SHOPKEEPER
    // ======================================

    const existingShopkeeper =
      await Shopkeeper.findOne({
        email: cleanEmail,
      });

    // Already verified account

    if (
      existingShopkeeper &&
      existingShopkeeper.isVerified
    ) {
      return res.status(400).json({
        message:
          "Account already exists with this email. Please login.",
      });
    }

    // ======================================
    // HASH PASSWORD
    // ======================================

    const hashedPassword =
      await bcrypt.hash(password, 10);

    // ======================================
    // GENERATE OTP
    // ======================================

    const otp = generateOTP();

    // OTP valid for 10 minutes

    const otpExpiresAt =
      new Date(
        Date.now() +
          10 * 60 * 1000
      );

    let shopkeeper;

    // ======================================
    // UPDATE UNVERIFIED ACCOUNT
    // ======================================

    if (existingShopkeeper) {
      existingShopkeeper.shopName =
        shopName.trim();

      existingShopkeeper.ownerName =
        ownerName.trim();

      existingShopkeeper.password =
        hashedPassword;

      existingShopkeeper.otp =
        otp;

      existingShopkeeper.otpExpiresAt =
        otpExpiresAt;

      existingShopkeeper.isVerified =
        false;

      shopkeeper =
        await existingShopkeeper.save();
    }

    // ======================================
    // CREATE NEW ACCOUNT
    // ======================================

    else {
      shopkeeper =
        await Shopkeeper.create({
          shopName:
            shopName.trim(),

          ownerName:
            ownerName.trim(),

          email:
            cleanEmail,

          password:
            hashedPassword,

          isVerified:
            false,

          otp:
            otp,

          otpExpiresAt:
            otpExpiresAt,
        });
    }

    // ======================================
    // SEND OTP EMAIL
    // ======================================

    try {
      await transporter.sendMail({
        from:
          `"Digital Khata" <${process.env.EMAIL_USER}>`,

        to:
          cleanEmail,

        subject:
          "Verify Your Digital Khata Account",

        text:
`Hello ${shopkeeper.ownerName},

Welcome to Digital Khata.

Your shop:
${shopkeeper.shopName}

Your verification OTP is:

${otp}

This OTP is valid for 10 minutes.

Do not share this OTP with anyone.

Thank you,
Digital Khata`,
      });
    } catch (emailError) {
      console.log(
        "OTP Email Error:",
        emailError.message
      );

      return res.status(500).json({
        message:
          "Account created but OTP email could not be sent. Please try again.",
      });
    }

    // ======================================
    // RESPONSE
    // ======================================

    res.status(201).json({
      message:
        "OTP sent successfully. Please verify your email.",

      email:
        shopkeeper.email,
    });
  } catch (error) {
    console.log(
      "Register Error:",
      error.message
    );

    res.status(500).json({
      message:
        "Unable to register shopkeeper.",
    });
  }
});

// ==========================================
// VERIFY OTP
// ==========================================

router.post(
  "/verify-otp",

  async (req, res) => {
    try {
      const {
        email,
        otp,
      } = req.body;

      if (!email || !otp) {
        return res.status(400).json({
          message:
            "Email and OTP are required.",
        });
      }

      const cleanEmail =
        email.trim().toLowerCase();

      // ======================================
      // FIND SHOPKEEPER
      // ======================================

      const shopkeeper =
        await Shopkeeper.findOne({
          email: cleanEmail,
        });

      if (!shopkeeper) {
        return res.status(404).json({
          message:
            "Account not found.",
        });
      }

      if (shopkeeper.isVerified) {
        return res.status(400).json({
          message:
            "Account is already verified. Please login.",
        });
      }

      // ======================================
      // CHECK OTP
      // ======================================

      if (
        String(shopkeeper.otp) !==
        String(otp).trim()
      ) {
        return res.status(400).json({
          message:
            "Invalid OTP.",
        });
      }

      // ======================================
      // CHECK OTP EXPIRY
      // ======================================

      if (
        !shopkeeper.otpExpiresAt ||
        shopkeeper.otpExpiresAt <
          new Date()
      ) {
        return res.status(400).json({
          message:
            "OTP has expired. Please register again to get a new OTP.",
        });
      }

      // ======================================
      // VERIFY ACCOUNT
      // ======================================

      shopkeeper.isVerified =
        true;

      shopkeeper.otp =
        null;

      shopkeeper.otpExpiresAt =
        null;

      await shopkeeper.save();

      // ======================================
      // CREATE JWT TOKEN
      // ======================================

      const token = jwt.sign(
        {
          shopkeeperId:
            shopkeeper._id,
        },

        process.env.JWT_SECRET,

        {
          expiresIn: "7d",
        }
      );

      // ======================================
      // RESPONSE
      // ======================================

      res.status(200).json({
        message:
          "Email verified successfully.",

        token,

        shopkeeper: {
          id:
            shopkeeper._id,

          shopName:
            shopkeeper.shopName,

          ownerName:
            shopkeeper.ownerName,

          email:
            shopkeeper.email,
        },
      });
    } catch (error) {
      console.log(
        "Verify OTP Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to verify OTP.",
      });
    }
  }
);

// ==========================================
// LOGIN SHOPKEEPER
// ==========================================

router.post(
  "/login",

  async (req, res) => {
    try {
      const {
        email,
        password,
      } = req.body;

      // ======================================
      // VALIDATION
      // ======================================

      if (!email || !password) {
        return res.status(400).json({
          message:
            "Email and password are required.",
        });
      }

      const cleanEmail =
        email.trim().toLowerCase();

      // ======================================
      // FIND ACCOUNT
      // ======================================

      const shopkeeper =
        await Shopkeeper.findOne({
          email: cleanEmail,
        });

      if (!shopkeeper) {
        return res.status(400).json({
          message:
            "Invalid email or password.",
        });
      }

      // ======================================
      // CHECK VERIFICATION
      // ======================================

      if (!shopkeeper.isVerified) {
        return res.status(403).json({
          message:
            "Please verify your email before login.",
        });
      }

      // ======================================
      // CHECK PASSWORD
      // ======================================

      const passwordMatched =
        await bcrypt.compare(
          password,
          shopkeeper.password
        );

      if (!passwordMatched) {
        return res.status(400).json({
          message:
            "Invalid email or password.",
        });
      }

      // ======================================
      // CREATE JWT
      // ======================================

      const token = jwt.sign(
        {
          shopkeeperId:
            shopkeeper._id,
        },

        process.env.JWT_SECRET,

        {
          expiresIn: "7d",
        }
      );

      // ======================================
      // RESPONSE
      // ======================================

      res.status(200).json({
        message:
          "Login successful.",

        token,

        shopkeeper: {
          id:
            shopkeeper._id,

          shopName:
            shopkeeper.shopName,

          ownerName:
            shopkeeper.ownerName,

          email:
            shopkeeper.email,
        },
      });
    } catch (error) {
      console.log(
        "Login Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to login.",
      });
    }
  }
);

module.exports = router;