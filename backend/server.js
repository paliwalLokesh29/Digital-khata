const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const dns = require("dns");
const nodemailer = require("nodemailer");

// ==========================================
// LOAD ENV FIRST
// ==========================================

dotenv.config();

// ==========================================
// MODELS
// ==========================================

const Customer = require("./models/Customer");
const Transaction = require("./models/Transaction");
const Product = require("./models/Product");
const Shopkeeper = require("./models/Shopkeeper");

// ==========================================
// ROUTES + AUTH
// ==========================================

const authRoutes = require("./routes/authRoutes");
const authMiddleware = require("./middleware/authMiddleware");

// ==========================================
// DNS
// ==========================================

dns.setServers(["8.8.8.8", "8.8.4.4"]);

// ==========================================
// EXPRESS
// ==========================================

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// ==========================================
// PUBLIC AUTH ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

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
// SEND EMAIL FUNCTION
// ==========================================

const sendEmail = async ({
  to,
  subject,
  text,
}) => {
  try {
    if (!to) {
      console.log(
        "Email skipped: Receiver email not available."
      );

      return;
    }

    if (
      !process.env.EMAIL_USER ||
      !process.env.EMAIL_PASS
    ) {
      console.log(
        "Email skipped: EMAIL_USER or EMAIL_PASS missing."
      );

      return;
    }

    await transporter.sendMail({
      from: `"Digital Khata" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
    });

    console.log(
      `Email sent successfully to ${to}`
    );
  } catch (error) {
    console.log(
      "Email Send Error:",
      error.message
    );
  }
};

// ==========================================
// CUSTOMER OTP TEMP STORAGE
// ==========================================

// Server restart hone par OTP clear ho jayenge.
// Development ke liye ye bilkul fine hai.

const customerOtpStore = new Map();

// ==========================================
// TEST ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.send(
    "Digital Khata Backend is Running!"
  );
});

// ==========================================
// PROTECT BUSINESS APIs
// ==========================================

app.use(
  "/api/customers",
  authMiddleware
);

app.use(
  "/api/transactions",
  authMiddleware
);

app.use(
  "/api/products",
  authMiddleware
);

// =====================================================
// CUSTOMER APIs
// =====================================================

// ==========================================
// GET ALL CUSTOMERS
// ==========================================

app.get(
  "/api/customers",

  async (req, res) => {
    try {
      const customers =
        await Customer.find({
          shopkeeper:
            req.shopkeeperId,
        }).sort({
          createdAt: -1,
        });

      res.status(200).json(
        customers
      );
    } catch (error) {
      console.log(
        "Get Customers Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to get customers.",
      });
    }
  }
);

// ==========================================
// SEND CUSTOMER OTP
// ==========================================

app.post(
  "/api/customers/send-otp",

  async (req, res) => {
    try {
      const {
        name,
        phone,
        email,
      } = req.body;

      // ------------------------------
      // Validation
      // ------------------------------

      if (
        !name ||
        !phone ||
        !email
      ) {
        return res
          .status(400)
          .json({
            message:
              "Name, phone and email are required.",
          });
      }

      const cleanName =
        String(name).trim();

      const cleanPhone =
        String(phone).trim();

      const cleanEmail =
        String(email)
          .trim()
          .toLowerCase();

      // Phone validation

      if (
        !/^\d{10}$/.test(
          cleanPhone
        )
      ) {
        return res
          .status(400)
          .json({
            message:
              "Phone number must contain 10 digits.",
          });
      }

      // Email validation

      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          cleanEmail
        )
      ) {
        return res
          .status(400)
          .json({
            message:
              "Please enter a valid email address.",
          });
      }

      // ------------------------------
      // Check duplicate
      // Only current shop
      // ------------------------------

      const existingCustomer =
        await Customer.findOne({
          shopkeeper:
            req.shopkeeperId,

          $or: [
            {
              phone:
                cleanPhone,
            },

            {
              email:
                cleanEmail,
            },
          ],
        });

      if (existingCustomer) {
        return res
          .status(400)
          .json({
            message:
              "Customer with this phone or email already exists.",
          });
      }

      // ------------------------------
      // Generate 6 digit OTP
      // ------------------------------

      const otp =
        Math.floor(
          100000 +
            Math.random() *
              900000
        ).toString();

      // ------------------------------
      // OTP Key
      // ------------------------------

      const otpKey =
        `${req.shopkeeperId}:${cleanEmail}`;

      // ------------------------------
      // Store OTP for 5 minutes
      // ------------------------------

      customerOtpStore.set(
        otpKey,
        {
          otp,

          name:
            cleanName,

          phone:
            cleanPhone,

          email:
            cleanEmail,

          expiresAt:
            Date.now() +
            5 * 60 * 1000,
        }
      );

      // ------------------------------
      // Find Shopkeeper
      // ------------------------------

      const shopkeeper =
        await Shopkeeper.findById(
          req.shopkeeperId
        );

      const shopName =
        shopkeeper?.shopName ||
        "Digital Khata";

      // ------------------------------
      // Send OTP
      // ------------------------------

      await transporter.sendMail({
        from:
          `"${shopName}" <${process.env.EMAIL_USER}>`,

        to:
          cleanEmail,

        subject:
          `Verification OTP - ${shopName}`,

        text:
`Hello ${cleanName},

Welcome to ${shopName}.

Your customer verification OTP is:

${otp}

This OTP is valid for 5 minutes.

Do not share this OTP with anyone.

Thank you,
${shopName}`,
      });

      console.log(
        `Customer OTP sent successfully to ${cleanEmail}`
      );

      // ------------------------------
      // Response
      // ------------------------------

      res.status(200).json({
        message:
          "OTP sent successfully to customer email.",

        email:
          cleanEmail,
      });
    } catch (error) {
      console.log(
        "Customer OTP Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to send customer OTP.",
      });
    }
  }
);

// ==========================================
// VERIFY OTP + CREATE CUSTOMER
// ==========================================

app.post(
  "/api/customers/verify-otp",

  async (req, res) => {
    try {
      const {
        email,
        otp,
      } = req.body;

      if (
        !email ||
        !otp
      ) {
        return res
          .status(400)
          .json({
            message:
              "Email and OTP are required.",
          });
      }

      const cleanEmail =
        String(email)
          .trim()
          .toLowerCase();

      const cleanOtp =
        String(otp).trim();

      const otpKey =
        `${req.shopkeeperId}:${cleanEmail}`;

      const storedData =
        customerOtpStore.get(
          otpKey
        );

      // ------------------------------
      // OTP not found
      // ------------------------------

      if (!storedData) {
        return res
          .status(400)
          .json({
            message:
              "OTP not found. Please send OTP again.",
          });
      }

      // ------------------------------
      // OTP expired
      // ------------------------------

      if (
        Date.now() >
        storedData.expiresAt
      ) {
        customerOtpStore.delete(
          otpKey
        );

        return res
          .status(400)
          .json({
            message:
              "OTP expired. Please send OTP again.",
          });
      }

      // ------------------------------
      // Wrong OTP
      // ------------------------------

      if (
        cleanOtp !==
        storedData.otp
      ) {
        return res
          .status(400)
          .json({
            message:
              "Invalid OTP.",
          });
      }

      // ------------------------------
      // Duplicate check again
      // ------------------------------

      const existingCustomer =
        await Customer.findOne({
          shopkeeper:
            req.shopkeeperId,

          $or: [
            {
              phone:
                storedData.phone,
            },

            {
              email:
                storedData.email,
            },
          ],
        });

      if (existingCustomer) {
        customerOtpStore.delete(
          otpKey
        );

        return res
          .status(400)
          .json({
            message:
              "Customer already exists.",
          });
      }

      // ------------------------------
      // Create Customer
      // ------------------------------

      const newCustomer =
        new Customer({
          shopkeeper:
            req.shopkeeperId,

          name:
            storedData.name,

          phone:
            storedData.phone,

          email:
            storedData.email,

          balance:
            0,
        });

      const savedCustomer =
        await newCustomer.save();

      // Delete OTP after success

      customerOtpStore.delete(
        otpKey
      );

      // ------------------------------
      // Shop details
      // ------------------------------

      const shopkeeper =
        await Shopkeeper.findById(
          req.shopkeeperId
        );

      const shopName =
        shopkeeper?.shopName ||
        "Digital Khata";

      // ------------------------------
      // Welcome Email
      // ------------------------------

      await sendEmail({
        to:
          savedCustomer.email,

        subject:
          `Welcome to ${shopName}`,

        text:
`Hello ${savedCustomer.name},

Your customer account has been verified successfully.

Shop: ${shopName}

Phone: ${savedCustomer.phone}

Current Pending Balance: Rs. 0

Thank you,
${shopName}`,
      });

      // ------------------------------
      // Response
      // ------------------------------

      res.status(201).json({
        message:
          "Customer verified and added successfully.",

        customer:
          savedCustomer,
      });
    } catch (error) {
      console.log(
        "Verify Customer OTP Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to verify customer OTP.",
      });
    }
  }
);

// ==========================================
// UPDATE CUSTOMER
// ==========================================

app.put(
  "/api/customers/:id",

  async (req, res) => {
    try {
      const {
        name,
        phone,
        email,
      } = req.body;

      const customer =
        await Customer.findOne({
          _id:
            req.params.id,

          shopkeeper:
            req.shopkeeperId,
        });

      if (!customer) {
        return res
          .status(404)
          .json({
            message:
              "Customer not found in your shop.",
          });
      }

      // ------------------------------
      // Name
      // ------------------------------

      if (
        name !== undefined
      ) {
        const cleanName =
          String(name).trim();

        if (!cleanName) {
          return res
            .status(400)
            .json({
              message:
                "Customer name cannot be empty.",
            });
        }

        customer.name =
          cleanName;
      }

      // ------------------------------
      // Phone
      // ------------------------------

      if (
        phone !== undefined
      ) {
        const cleanPhone =
          String(phone).trim();

        if (
          !/^\d{10}$/.test(
            cleanPhone
          )
        ) {
          return res
            .status(400)
            .json({
              message:
                "Phone number must contain 10 digits.",
            });
        }

        // Check duplicate phone

        const duplicatePhone =
          await Customer.findOne({
            _id: {
              $ne:
                customer._id,
            },

            shopkeeper:
              req.shopkeeperId,

            phone:
              cleanPhone,
          });

        if (duplicatePhone) {
          return res
            .status(400)
            .json({
              message:
                "Another customer already uses this phone number.",
            });
        }

        customer.phone =
          cleanPhone;
      }

      // ------------------------------
      // Email
      // ------------------------------

      if (
        email !== undefined
      ) {
        const cleanEmail =
          String(email)
            .trim()
            .toLowerCase();

        if (
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            cleanEmail
          )
        ) {
          return res
            .status(400)
            .json({
              message:
                "Please enter a valid email address.",
            });
        }

        // Check duplicate email

        const duplicateEmail =
          await Customer.findOne({
            _id: {
              $ne:
                customer._id,
            },

            shopkeeper:
              req.shopkeeperId,

            email:
              cleanEmail,
          });

        if (duplicateEmail) {
          return res
            .status(400)
            .json({
              message:
                "Another customer already uses this email.",
            });
        }

        customer.email =
          cleanEmail;
      }

      // ------------------------------
      // Save
      // ------------------------------

      const updatedCustomer =
        await customer.save();

      res.status(200).json({
        message:
          "Customer updated successfully.",

        customer:
          updatedCustomer,
      });
    } catch (error) {
      console.log(
        "Update Customer Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to update customer.",
      });
    }
  }
);

// =====================================================
// TRANSACTION APIs
// =====================================================

// ==========================================
// ADD UDHAAR
// ==========================================

app.post(
  "/api/transactions/udhaar",

  async (req, res) => {
    try {
      const {
        customerId,
        productId,
        quantity,
        note,
      } = req.body;

      // ------------------------------
      // Validation
      // ------------------------------

      if (
        !customerId ||
        !productId ||
        !quantity
      ) {
        return res
          .status(400)
          .json({
            message:
              "Customer, product and quantity are required.",
          });
      }

      const quantityNumber =
        Number(quantity);

      if (
        !Number.isInteger(
          quantityNumber
        ) ||
        quantityNumber <= 0
      ) {
        return res
          .status(400)
          .json({
            message:
              "Quantity must be a positive whole number.",
          });
      }

      // ------------------------------
      // Customer current shop
      // ------------------------------

      const customer =
        await Customer.findOne({
          _id:
            customerId,

          shopkeeper:
            req.shopkeeperId,
        });

      if (!customer) {
        return res
          .status(404)
          .json({
            message:
              "Customer not found in your shop.",
          });
      }

      // ------------------------------
      // Product current shop
      // ------------------------------

      const product =
        await Product.findOne({
          _id:
            productId,

          shopkeeper:
            req.shopkeeperId,
        });

      if (!product) {
        return res
          .status(404)
          .json({
            message:
              "Product not found in your shop.",
          });
      }

      // ------------------------------
      // Stock check
      // ------------------------------

      if (
        Number(
          product.stock
        ) <
        quantityNumber
      ) {
        return res
          .status(400)
          .json({
            message:
              `Only ${product.stock} ${product.unit} available in stock.`,
          });
      }

      // ------------------------------
      // Amount
      // ------------------------------

      const pricePerItem =
        Number(
          product.price
        );

      const totalAmount =
        pricePerItem *
        quantityNumber;

      if (
        totalAmount <= 0
      ) {
        return res
          .status(400)
          .json({
            message:
              "Invalid product price.",
          });
      }

      // ------------------------------
      // Transaction
      // ------------------------------

      const transaction =
        new Transaction({
          shopkeeper:
            req.shopkeeperId,

          customer:
            customer._id,

          product:
            product._id,

          item:
            product.name,

          price:
            pricePerItem,

          quantity:
            quantityNumber,

          amount:
            totalAmount,

          type:
            "UDHAAR",

          note:
            note || "",
        });

      // ------------------------------
      // Balance
      // ------------------------------

      customer.balance =
        Number(
          customer.balance
        ) +
        totalAmount;

      // ------------------------------
      // Stock
      // ------------------------------

      product.stock =
        Number(
          product.stock
        ) -
        quantityNumber;

      // ------------------------------
      // Save
      // ------------------------------

      const savedTransaction =
        await transaction.save();

      await customer.save();

      await product.save();

      // ------------------------------
      // Shopkeeper
      // ------------------------------

      const shopkeeper =
        await Shopkeeper.findById(
          req.shopkeeperId
        );

      const shopName =
        shopkeeper?.shopName ||
        "Digital Khata";

      // ------------------------------
      // Customer Email
      // ------------------------------

      await sendEmail({
        to:
          customer.email,

        subject:
          `Udhaar Added - ${shopName}`,

        text:
`Hello ${customer.name},

Your udhaar has been added successfully.

Shop: ${shopName}

Product: ${product.name}
Quantity: ${quantityNumber}
Price per item: Rs. ${pricePerItem}

Udhaar Added: Rs. ${totalAmount}

Total Pending Balance: Rs. ${customer.balance}

Thank you,
${shopName}`,
      });

      // ------------------------------
      // Response
      // ------------------------------

      res.status(201).json({
        message:
          "Udhaar added successfully.",

        transaction:
          savedTransaction,

        customer,

        product,
      });
    } catch (error) {
      console.log(
        "Add Udhaar Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to add udhaar.",
      });
    }
  }
);

// ==========================================
// RECEIVE PAYMENT
// ==========================================

app.post(
  "/api/transactions/payment",

  async (req, res) => {
    try {
      const {
        customerId,
        amount,
        note,
      } = req.body;

      // ------------------------------
      // Validation
      // ------------------------------

      if (
        !customerId ||
        !amount
      ) {
        return res
          .status(400)
          .json({
            message:
              "Customer and payment amount are required.",
          });
      }

      const paymentAmount =
        Number(amount);

      if (
        Number.isNaN(
          paymentAmount
        ) ||
        paymentAmount <= 0
      ) {
        return res
          .status(400)
          .json({
            message:
              "Payment amount must be greater than 0.",
          });
      }

      // ------------------------------
      // Customer
      // ------------------------------

      const customer =
        await Customer.findOne({
          _id:
            customerId,

          shopkeeper:
            req.shopkeeperId,
        });

      if (!customer) {
        return res
          .status(404)
          .json({
            message:
              "Customer not found in your shop.",
          });
      }

      // ------------------------------
      // Payment check
      // ------------------------------

      if (
        paymentAmount >
        Number(
          customer.balance
        )
      ) {
        return res
          .status(400)
          .json({
            message:
              "Payment cannot be greater than outstanding balance.",
          });
      }

      // ------------------------------
      // Transaction
      // ------------------------------

      const transaction =
        new Transaction({
          shopkeeper:
            req.shopkeeperId,

          customer:
            customer._id,

          product:
            null,

          item:
            "Payment Received",

          price:
            0,

          quantity:
            1,

          amount:
            paymentAmount,

          type:
            "PAYMENT",

          note:
            note || "",
        });

      const savedTransaction =
        await transaction.save();

      // ------------------------------
      // Balance
      // ------------------------------

      customer.balance =
        Number(
          customer.balance
        ) -
        paymentAmount;

      await customer.save();

      // ------------------------------
      // Shopkeeper
      // ------------------------------

      const shopkeeper =
        await Shopkeeper.findById(
          req.shopkeeperId
        );

      const shopName =
        shopkeeper?.shopName ||
        "Digital Khata";

      // ------------------------------
      // Customer Email
      // ------------------------------

      await sendEmail({
        to:
          customer.email,

        subject:
          `Payment Received - ${shopName}`,

        text:
`Hello ${customer.name},

Your payment has been received successfully.

Shop: ${shopName}

Payment Received: Rs. ${paymentAmount}

Remaining Balance: Rs. ${customer.balance}

Thank you,
${shopName}`,
      });

      // ------------------------------
      // Shopkeeper Email
      // ------------------------------

      await sendEmail({
        to:
          shopkeeper?.email,

        subject:
          `Payment Received from ${customer.name}`,

        text:
`Payment received in ${shopName}.

Customer: ${customer.name}

Phone: ${customer.phone || "Not available"}

Customer Email: ${customer.email || "Not available"}

Amount Received: Rs. ${paymentAmount}

Remaining Balance: Rs. ${customer.balance}`,
      });

      // ------------------------------
      // Response
      // ------------------------------

      res.status(201).json({
        message:
          "Payment received successfully.",

        transaction:
          savedTransaction,

        customer,
      });
    } catch (error) {
      console.log(
        "Receive Payment Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to receive payment.",
      });
    }
  }
);

// ==========================================
// GET TRANSACTIONS OF ONE CUSTOMER
// ==========================================

app.get(
  "/api/transactions/customer/:customerId",

  async (req, res) => {
    try {
      const customer =
        await Customer.findOne({
          _id:
            req.params.customerId,

          shopkeeper:
            req.shopkeeperId,
        });

      if (!customer) {
        return res
          .status(404)
          .json({
            message:
              "Customer not found in your shop.",
          });
      }

      const transactions =
        await Transaction.find({
          customer:
            customer._id,

          shopkeeper:
            req.shopkeeperId,
        })
          .populate(
            "product",
            "name category price stock unit"
          )
          .sort({
            createdAt: -1,
          });

      res.status(200).json(
        transactions
      );
    } catch (error) {
      console.log(
        "Customer Transactions Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to get customer transactions.",
      });
    }
  }
);

// ==========================================
// GET ALL TRANSACTIONS
// ==========================================

app.get(
  "/api/transactions",

  async (req, res) => {
    try {
      const transactions =
        await Transaction.find({
          shopkeeper:
            req.shopkeeperId,
        })

          .populate(
            "customer",
            "name phone email balance"
          )

          .populate(
            "product",
            "name category price stock unit"
          )

          .sort({
            createdAt: -1,
          });

      res.status(200).json(
        transactions
      );
    } catch (error) {
      console.log(
        "Get Transactions Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to get transactions.",
      });
    }
  }
);

// =====================================================
// PRODUCT APIs
// =====================================================

// ==========================================
// GET ALL PRODUCTS
// ==========================================

app.get(
  "/api/products",

  async (req, res) => {
    try {
      const products =
        await Product.find({
          shopkeeper:
            req.shopkeeperId,
        }).sort({
          createdAt: -1,
        });

      res.status(200).json(
        products
      );
    } catch (error) {
      console.log(
        "Get Products Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to get products.",
      });
    }
  }
);

// ==========================================
// ADD PRODUCT
// ==========================================

app.post(
  "/api/products",

  async (req, res) => {
    try {
      const {
        name,
        category,
        price,
        stock,
        unit,
      } = req.body;

      if (
        !name ||
        price === undefined ||
        stock === undefined
      ) {
        return res
          .status(400)
          .json({
            message:
              "Product name, price and stock are required.",
          });
      }

      const productPrice =
        Number(price);

      const productStock =
        Number(stock);

      // Price

      if (
        Number.isNaN(
          productPrice
        ) ||
        productPrice < 0
      ) {
        return res
          .status(400)
          .json({
            message:
              "Price must be a valid positive number.",
          });
      }

      // Stock

      if (
        !Number.isInteger(
          productStock
        ) ||
        productStock < 0
      ) {
        return res
          .status(400)
          .json({
            message:
              "Stock must be a valid whole number.",
          });
      }

      // ------------------------------
      // Create
      // ------------------------------

      const newProduct =
        new Product({
          shopkeeper:
            req.shopkeeperId,

          name:
            String(name).trim(),

          category:
            String(
              category ||
                "General"
            ).trim() ||
            "General",

          price:
            productPrice,

          stock:
            productStock,

          unit:
            String(
              unit ||
                "piece"
            ).trim() ||
            "piece",
        });

      const savedProduct =
        await newProduct.save();

      res.status(201).json({
        message:
          "Product added successfully.",

        product:
          savedProduct,
      });
    } catch (error) {
      console.log(
        "Add Product Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to add product.",
      });
    }
  }
);

// ==========================================
// GET SINGLE PRODUCT
// ==========================================

app.get(
  "/api/products/:id",

  async (req, res) => {
    try {
      const product =
        await Product.findOne({
          _id:
            req.params.id,

          shopkeeper:
            req.shopkeeperId,
        });

      if (!product) {
        return res
          .status(404)
          .json({
            message:
              "Product not found in your shop.",
          });
      }

      res.status(200).json(
        product
      );
    } catch (error) {
      console.log(
        "Get Single Product Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to get product.",
      });
    }
  }
);

// ==========================================
// UPDATE PRODUCT
// ==========================================

app.put(
  "/api/products/:id",

  async (req, res) => {
    try {
      const {
        name,
        category,
        price,
        stock,
        unit,
      } = req.body;

      // ------------------------------
      // Price validation
      // ------------------------------

      if (
        price !== undefined
      ) {
        const productPrice =
          Number(price);

        if (
          Number.isNaN(
            productPrice
          ) ||
          productPrice < 0
        ) {
          return res
            .status(400)
            .json({
              message:
                "Price must be a valid positive number.",
            });
        }
      }

      // ------------------------------
      // Stock validation
      // ------------------------------

      if (
        stock !== undefined
      ) {
        const productStock =
          Number(stock);

        if (
          !Number.isInteger(
            productStock
          ) ||
          productStock < 0
        ) {
          return res
            .status(400)
            .json({
              message:
                "Stock must be a valid whole number.",
            });
        }
      }

      // ------------------------------
      // Update
      // ------------------------------

      const updateData = {};

      if (
        name !== undefined
      ) {
        updateData.name =
          String(name).trim();
      }

      if (
        category !== undefined
      ) {
        updateData.category =
          String(category)
            .trim() ||
          "General";
      }

      if (
        price !== undefined
      ) {
        updateData.price =
          Number(price);
      }

      if (
        stock !== undefined
      ) {
        updateData.stock =
          Number(stock);
      }

      if (
        unit !== undefined
      ) {
        updateData.unit =
          String(unit)
            .trim() ||
          "piece";
      }

      const updatedProduct =
        await Product.findOneAndUpdate(
          {
            _id:
              req.params.id,

            shopkeeper:
              req.shopkeeperId,
          },

          updateData,

          {
            new: true,
            runValidators: true,
          }
        );

      if (!updatedProduct) {
        return res
          .status(404)
          .json({
            message:
              "Product not found in your shop.",
          });
      }

      res.status(200).json({
        message:
          "Product updated successfully.",

        product:
          updatedProduct,
      });
    } catch (error) {
      console.log(
        "Update Product Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to update product.",
      });
    }
  }
);

// ==========================================
// DELETE PRODUCT
// ==========================================

app.delete(
  "/api/products/:id",

  async (req, res) => {
    try {
      const deletedProduct =
        await Product.findOneAndDelete({
          _id:
            req.params.id,

          shopkeeper:
            req.shopkeeperId,
        });

      if (!deletedProduct) {
        return res
          .status(404)
          .json({
            message:
              "Product not found in your shop.",
          });
      }

      res.status(200).json({
        message:
          "Product deleted successfully.",

        product:
          deletedProduct,
      });
    } catch (error) {
      console.log(
        "Delete Product Error:",
        error.message
      );

      res.status(500).json({
        message:
          "Unable to delete product.",
      });
    }
  }
);

// ==========================================
// CONNECT MONGODB
// ==========================================

mongoose
  .connect(
    process.env.MONGO_URI
  )

  .then(() => {
    console.log(
      "MongoDB Connected Successfully!"
    );

    app.listen(
      PORT,

      () => {
        console.log(
          `Server is running on http://localhost:${PORT}`
        );
      }
    );
  })

  .catch((error) => {
    console.log(
      "MongoDB Connection Error:"
    );

    console.log(
      error.message
    );
  });