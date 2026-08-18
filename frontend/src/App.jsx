import { useEffect, useMemo, useState } from "react";
import "./App.css";

function App() {
  const API_URL = "http://localhost:5000";

  // =========================================================
  // AUTH
  // =========================================================

  const [authPage, setAuthPage] = useState("login");
  const [authLoading, setAuthLoading] = useState(false);

  const [token, setToken] = useState(
    () => localStorage.getItem("digitalKhataToken") || ""
  );

  const [shopkeeper, setShopkeeper] = useState(() => {
    try {
      return (
        JSON.parse(
          localStorage.getItem("digitalKhataShopkeeper")
        ) || null
      );
    } catch {
      return null;
    }
  });

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  const [registerForm, setRegisterForm] = useState({
    shopName: "",
    ownerName: "",
    email: "",
    password: "",
  });

  const [otpForm, setOtpForm] = useState({
    email: "",
    otp: "",
  });

  // =========================================================
  // MAIN DATA
  // =========================================================

  const [activeMenu, setActiveMenu] = useState("Dashboard");

  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(false);

  // =========================================================
  // MODALS
  // =========================================================

  const [showCustomerForm, setShowCustomerForm] =
    useState(false);

  const [showPaymentForm, setShowPaymentForm] =
    useState(false);

  const [showProductForm, setShowProductForm] =
    useState(false);

  const [editingProduct, setEditingProduct] =
    useState(null);

  const [savingCustomer, setSavingCustomer] =
    useState(false);

  const [savingTransaction, setSavingTransaction] =
    useState(false);

  const [savingProduct, setSavingProduct] =
    useState(false);

  // =========================================================
  // CUSTOMER
  // =========================================================

  const [selectedCustomer, setSelectedCustomer] =
    useState(null);

  const [
    customerTransactions,
    setCustomerTransactions,
  ] = useState([]);

  const [customerForm, setCustomerForm] = useState({
    name: "",
    phone: "",
    email: "",
  });

  const [customerOtpSent, setCustomerOtpSent] = useState(false);
  const [customerOtp, setCustomerOtp] = useState("");
  const [editingCustomer, setEditingCustomer] = useState(null);

  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    note: "",
  });

  // =========================================================
  // PRODUCT
  // =========================================================

  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    price: "",
    stock: "",
    unit: "piece",
  });

  // =========================================================
  // FAST ENTRY
  // =========================================================

  const [fastCustomerSearch, setFastCustomerSearch] =
    useState("");

  const [fastProductSearch, setFastProductSearch] =
    useState("");

  const [fastCustomer, setFastCustomer] =
    useState(null);

  const [fastProduct, setFastProduct] =
    useState(null);

  const [fastQuantity, setFastQuantity] =
    useState(1);

  const [fastNote, setFastNote] =
    useState("");

  const [fastSaving, setFastSaving] =
    useState(false);

  // =========================================================
  // MENU
  // =========================================================

  const menuItems = [
    { name: "Dashboard", icon: "▦" },
    { name: "Fast Entry", icon: "⚡" },
    { name: "Customers", icon: "👥" },
    { name: "Transactions", icon: "↔" },
    { name: "Inventory", icon: "📦" },
  ];

  // =========================================================
  // AUTH HEADER
  // =========================================================

  const authHeaders = () => {
    const savedToken =
      localStorage.getItem("digitalKhataToken");

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${savedToken}`,
    };
  };

  // =========================================================
  // HANDLE 401
  // =========================================================

  const checkUnauthorized = (response) => {
    if (response.status === 401) {
      localStorage.removeItem("digitalKhataToken");
      localStorage.removeItem(
        "digitalKhataShopkeeper"
      );

      setToken("");
      setShopkeeper(null);
      setAuthPage("login");

      alert(
        "Session expired. Please login again."
      );

      return true;
    }

    return false;
  };

  // =========================================================
  // FETCH CUSTOMERS
  // =========================================================

  const fetchCustomers = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/customers`,
        {
          headers: authHeaders(),
        }
      );

      if (checkUnauthorized(response)) {
        return [];
      }

      if (!response.ok) {
        throw new Error(
          "Unable to fetch customers"
        );
      }

      const data = await response.json();

      setCustomers(data);

      return data;
    } catch (error) {
      console.log(
        "Fetch Customers Error:",
        error.message
      );

      return [];
    }
  };

  // =========================================================
  // FETCH TRANSACTIONS
  // =========================================================

  const fetchTransactions = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/transactions`,
        {
          headers: authHeaders(),
        }
      );

      if (checkUnauthorized(response)) {
        return [];
      }

      if (!response.ok) {
        throw new Error(
          "Unable to fetch transactions"
        );
      }

      const data = await response.json();

      setTransactions(data);

      return data;
    } catch (error) {
      console.log(
        "Fetch Transactions Error:",
        error.message
      );

      return [];
    }
  };

  // =========================================================
  // FETCH PRODUCTS
  // =========================================================

  const fetchProducts = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/products`,
        {
          headers: authHeaders(),
        }
      );

      if (checkUnauthorized(response)) {
        return [];
      }

      if (!response.ok) {
        throw new Error(
          "Unable to fetch products"
        );
      }

      const data = await response.json();

      setProducts(data);

      return data;
    } catch (error) {
      console.log(
        "Fetch Products Error:",
        error.message
      );

      return [];
    }
  };

  // =========================================================
  // LOAD ALL
  // =========================================================

  const loadInitialData = async () => {
    try {
      setLoading(true);

      await Promise.all([
        fetchCustomers(),
        fetchTransactions(),
        fetchProducts(),
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && shopkeeper) {
      loadInitialData();
    } else {
      setLoading(false);
    }
  }, [token]);

  // =========================================================
  // REGISTER
  // =========================================================

  const handleRegister = async (e) => {
    e.preventDefault();

    if (
      !registerForm.shopName.trim() ||
      !registerForm.ownerName.trim() ||
      !registerForm.email.trim() ||
      !registerForm.password
    ) {
      alert("Please fill all details.");
      return;
    }

    if (registerForm.password.length < 6) {
      alert(
        "Password minimum 6 characters ka hona chahiye."
      );
      return;
    }

    try {
      setAuthLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/register`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            shopName:
              registerForm.shopName.trim(),

            ownerName:
              registerForm.ownerName.trim(),

            email:
              registerForm.email
                .trim()
                .toLowerCase(),

            password:
              registerForm.password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(
          data.message ||
            "Unable to create account."
        );

        return;
      }

      setOtpForm({
        email:
          registerForm.email
            .trim()
            .toLowerCase(),

        otp: "",
      });

      setAuthPage("otp");

      alert("OTP sent to your email.");
    } catch (error) {
      console.log(error);

      alert(
        "Backend server se connection nahi ho raha."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // =========================================================
  // VERIFY OTP
  // =========================================================

  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (
      !otpForm.email ||
      otpForm.otp.length !== 6
    ) {
      alert("6 digit OTP enter karo.");
      return;
    }

    try {
      setAuthLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/verify-otp`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify(otpForm),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(
          data.message ||
            "OTP verification failed."
        );

        return;
      }

      saveAuth(
        data.token,
        data.shopkeeper
      );

      alert(
        "Account verified successfully!"
      );
    } catch (error) {
      console.log(error);

      alert("OTP verify nahi ho paya.");
    } finally {
      setAuthLoading(false);
    }
  };

  // =========================================================
  // LOGIN
  // =========================================================

  const handleLogin = async (e) => {
    e.preventDefault();

    if (
      !loginForm.email.trim() ||
      !loginForm.password
    ) {
      alert(
        "Email aur password enter karo."
      );

      return;
    }

    try {
      setAuthLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/login`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            email:
              loginForm.email
                .trim()
                .toLowerCase(),

            password:
              loginForm.password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(
          data.message ||
            "Unable to login."
        );

        return;
      }

      saveAuth(
        data.token,
        data.shopkeeper
      );

      setLoginForm({
        email: "",
        password: "",
      });
    } catch (error) {
      console.log(error);

      alert(
        "Backend server se connection nahi ho raha."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // =========================================================
  // SAVE AUTH
  // =========================================================

  const saveAuth = (
    authToken,
    account
  ) => {
    localStorage.setItem(
      "digitalKhataToken",
      authToken
    );

    localStorage.setItem(
      "digitalKhataShopkeeper",
      JSON.stringify(account)
    );

    setToken(authToken);

    setShopkeeper(account);

    setActiveMenu("Dashboard");
  };

  // =========================================================
  // LOGOUT
  // =========================================================

  const handleLogout = () => {
    localStorage.removeItem(
      "digitalKhataToken"
    );

    localStorage.removeItem(
      "digitalKhataShopkeeper"
    );

    setToken("");

    setShopkeeper(null);

    setCustomers([]);

    setProducts([]);

    setTransactions([]);

    setSelectedCustomer(null);

    setCustomerTransactions([]);

    setAuthPage("login");
  };

  // =========================================================
  // CUSTOMER ADD / OTP / EDIT
  // =========================================================

  const resetCustomerModal = () => {
    setShowCustomerForm(false);
    setEditingCustomer(null);
    setCustomerOtpSent(false);
    setCustomerOtp("");
    setCustomerForm({ name: "", phone: "", email: "" });
  };

  const openAddCustomer = () => {
    setEditingCustomer(null);
    setCustomerOtpSent(false);
    setCustomerOtp("");
    setCustomerForm({ name: "", phone: "", email: "" });
    setShowCustomerForm(true);
  };

  const openEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setCustomerOtpSent(false);
    setCustomerOtp("");
    setCustomerForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
    });
    setShowCustomerForm(true);
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();

    if (!customerForm.name.trim() || !customerForm.phone.trim() || !customerForm.email.trim()) {
      alert("Customer ki sari details fill karo.");
      return;
    }

    if (!/^\d{10}$/.test(customerForm.phone.trim())) {
      alert("10 digit phone number enter karo.");
      return;
    }

    try {
      setSavingCustomer(true);

      if (editingCustomer) {
        const response = await fetch(`${API_URL}/api/customers/${editingCustomer._id}`, {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({
            name: customerForm.name.trim(),
            phone: customerForm.phone.trim(),
            email: customerForm.email.trim().toLowerCase(),
          }),
        });

        if (checkUnauthorized(response)) return;
        const data = await response.json();

        if (!response.ok) {
          alert(data.message || "Customer update nahi hua.");
          return;
        }

        await fetchCustomers();
        if (selectedCustomer?._id === editingCustomer._id) setSelectedCustomer(data.customer);
        resetCustomerModal();
        alert("Customer updated successfully!");
        return;
      }

      if (!customerOtpSent) {
        const response = await fetch(`${API_URL}/api/customers/send-otp`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            name: customerForm.name.trim(),
            phone: customerForm.phone.trim(),
            email: customerForm.email.trim().toLowerCase(),
          }),
        });

        if (checkUnauthorized(response)) return;
        const data = await response.json();

        if (!response.ok) {
          alert(data.message || "Customer OTP send nahi hua.");
          return;
        }

        setCustomerOtpSent(true);
        setCustomerOtp("");
        alert("OTP customer ke email par bhej diya gaya hai.");
        return;
      }

      if (!/^\d{6}$/.test(customerOtp)) {
        alert("6 digit OTP enter karo.");
        return;
      }

      const response = await fetch(`${API_URL}/api/customers/verify-otp`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          email: customerForm.email.trim().toLowerCase(),
          otp: customerOtp,
        }),
      });

      if (checkUnauthorized(response)) return;
      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Customer OTP verify nahi hua.");
        return;
      }

      await fetchCustomers();
      resetCustomerModal();
      alert("Customer verified and added successfully!");
    } catch (error) {
      console.log(error);
      alert(editingCustomer ? "Customer update nahi ho paya." : "Customer add nahi ho paya.");
    } finally {
      setSavingCustomer(false);
    }
  };

  // =========================================================
  // OPEN CUSTOMER KHATA
  // =========================================================

  const openCustomerKhata = async (
    customer
  ) => {
    try {
      setSelectedCustomer(customer);

      const response = await fetch(
        `${API_URL}/api/transactions/customer/${customer._id}`,
        {
          headers: authHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(
          data.message ||
            "Khata load nahi hua."
        );

        return;
      }

      setCustomerTransactions(data);

      setActiveMenu(
        "Customer Khata"
      );
    } catch (error) {
      console.log(error);

      alert(
        "Customer khata load nahi hua."
      );
    }
  };

  // =========================================================
  // REFRESH CUSTOMER KHATA
  // =========================================================

  const refreshCustomerKhata =
    async (customerId) => {
      const updatedCustomers =
        await fetchCustomers();

      const updated =
        updatedCustomers.find(
          (customer) =>
            customer._id === customerId
        );

      if (updated) {
        setSelectedCustomer(updated);
      }

      try {
        const response = await fetch(
          `${API_URL}/api/transactions/customer/${customerId}`,
          {
            headers: authHeaders(),
          }
        );

        if (response.ok) {
          const data =
            await response.json();

          setCustomerTransactions(data);
        }
      } catch (error) {
        console.log(error);
      }

      await fetchTransactions();
    };

  // =========================================================
  // PAYMENT
  // =========================================================

  const handlePayment = async (e) => {
    e.preventDefault();

    if (!selectedCustomer) {
      return;
    }

    const amount =
      Number(paymentForm.amount);

    if (!amount || amount <= 0) {
      alert(
        "Valid payment amount enter karo."
      );

      return;
    }

    if (
      amount >
      Number(
        selectedCustomer.balance
      )
    ) {
      alert(
        "Payment pending balance se jyada nahi ho sakti."
      );

      return;
    }

    try {
      setSavingTransaction(true);

      const response = await fetch(
        `${API_URL}/api/transactions/payment`,
        {
          method: "POST",

          headers: authHeaders(),

          body: JSON.stringify({
            customerId:
              selectedCustomer._id,

            amount,

            note:
              paymentForm.note.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(
          data.message ||
            "Payment failed."
        );

        return;
      }

      setPaymentForm({
        amount: "",
        note: "",
      });

      setShowPaymentForm(false);

      await refreshCustomerKhata(
        selectedCustomer._id
      );

      alert(
        "Payment received successfully!"
      );
    } catch (error) {
      console.log(error);

      alert(
        "Payment receive nahi hui."
      );
    } finally {
      setSavingTransaction(false);
    }
  };

  // =========================================================
  // SAVE PRODUCT
  // =========================================================

  const handleSaveProduct = async (e) => {
    e.preventDefault();

    if (
      !productForm.name.trim() ||
      productForm.price === "" ||
      productForm.stock === ""
    ) {
      alert(
        "Product name, price aur stock required hai."
      );

      return;
    }

    const price =
      Number(productForm.price);

    const stock =
      Number(productForm.stock);

    if (price < 0 || stock < 0) {
      alert(
        "Price aur stock negative nahi ho sakte."
      );

      return;
    }

    try {
      setSavingProduct(true);

      const url =
        editingProduct
          ? `${API_URL}/api/products/${editingProduct._id}`
          : `${API_URL}/api/products`;

      const response = await fetch(
        url,
        {
          method:
            editingProduct
              ? "PUT"
              : "POST",

          headers: authHeaders(),

          body: JSON.stringify({
            name:
              productForm.name.trim(),

            category:
              productForm.category.trim() ||
              "General",

            price,

            stock,

            unit:
              productForm.unit.trim() ||
              "piece",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(
          data.message ||
            "Unable to save product."
        );

        return;
      }

      await fetchProducts();

      closeProductForm();

      alert(
        editingProduct
          ? "Product updated!"
          : "Product added!"
      );
    } catch (error) {
      console.log(error);

      alert(
        "Product save nahi hua."
      );
    } finally {
      setSavingProduct(false);
    }
  };

  // =========================================================
  // PRODUCT MODAL
  // =========================================================

  const openProductForm = () => {
    setEditingProduct(null);

    setProductForm({
      name: "",
      category: "",
      price: "",
      stock: "",
      unit: "piece",
    });

    setShowProductForm(true);
  };

  const openEditProduct = (
    product
  ) => {
    setEditingProduct(product);

    setProductForm({
      name: product.name || "",

      category:
        product.category || "",

      price:
        String(
          product.price ?? ""
        ),

      stock:
        String(
          product.stock ?? ""
        ),

      unit:
        product.unit || "piece",
    });

    setShowProductForm(true);
  };

  const closeProductForm = () => {
    setShowProductForm(false);

    setEditingProduct(null);

    setProductForm({
      name: "",
      category: "",
      price: "",
      stock: "",
      unit: "piece",
    });
  };

  // =========================================================
  // DELETE PRODUCT
  // =========================================================

  const handleDeleteProduct =
    async (product) => {
      const confirmDelete =
        window.confirm(
          `${product.name} delete karna hai?`
        );

      if (!confirmDelete) {
        return;
      }

      try {
        const response =
          await fetch(
            `${API_URL}/api/products/${product._id}`,
            {
              method: "DELETE",

              headers:
                authHeaders(),
            }
          );

        const data =
          await response.json();

        if (!response.ok) {
          alert(
            data.message ||
              "Delete failed."
          );

          return;
        }

        await fetchProducts();

        alert(
          "Product deleted!"
        );
      } catch (error) {
        console.log(error);

        alert(
          "Product delete nahi hua."
        );
      }
    };

  // =========================================================
  // FAST SEARCH RESULTS
  // =========================================================

  const fastCustomerResults =
    useMemo(() => {
      const search =
        fastCustomerSearch
          .trim()
          .toLowerCase();

      if (
        !search ||
        fastCustomer
      ) {
        return [];
      }

      return customers
        .filter((customer) => {
          return (
            customer.name
              ?.toLowerCase()
              .includes(search) ||
            customer.phone
              ?.includes(search)
          );
        })
        .slice(0, 6);
    }, [
      fastCustomerSearch,
      fastCustomer,
      customers,
    ]);

  const fastProductResults =
    useMemo(() => {
      const search =
        fastProductSearch
          .trim()
          .toLowerCase();

      if (
        !search ||
        fastProduct
      ) {
        return [];
      }

      return products
        .filter((product) => {
          return product.name
            ?.toLowerCase()
            .includes(search);
        })
        .slice(0, 6);
    }, [
      fastProductSearch,
      fastProduct,
      products,
    ]);

  // =========================================================
  // FAST TOTAL
  // =========================================================

  const fastTotal =
    fastProduct
      ? Number(
          fastProduct.price
        ) *
        Number(
          fastQuantity || 0
        )
      : 0;

  // =========================================================
  // SELECT FAST CUSTOMER
  // =========================================================

  const selectFastCustomer = (
    customer
  ) => {
    setFastCustomer(customer);

    setFastCustomerSearch(
      customer.name
    );
  };

  // =========================================================
  // SELECT FAST PRODUCT
  // =========================================================

  const selectFastProduct = (
    product
  ) => {
    setFastProduct(product);

    setFastProductSearch(
      product.name
    );

    setFastQuantity(1);
  };

  // =========================================================
  // RESET FAST ENTRY
  // =========================================================

  const resetFastEntry = () => {
    setFastCustomer(null);

    setFastProduct(null);

    setFastCustomerSearch("");

    setFastProductSearch("");

    setFastQuantity(1);

    setFastNote("");
  };

  // =========================================================
  // FAST ADD UDHAAR
  // =========================================================

  const handleFastUdhaar =
    async (e) => {
      e.preventDefault();

      if (!fastCustomer) {
        alert(
          "Customer select karo."
        );

        return;
      }

      if (!fastProduct) {
        alert(
          "Product select karo."
        );

        return;
      }

      const quantity =
        Number(fastQuantity);

      if (
        !Number.isInteger(
          quantity
        ) ||
        quantity <= 0
      ) {
        alert(
          "Valid quantity enter karo."
        );

        return;
      }

      if (
        quantity >
        Number(
          fastProduct.stock
        )
      ) {
        alert(
          `Sirf ${fastProduct.stock} ${fastProduct.unit} stock available hai.`
        );

        return;
      }

      try {
        setFastSaving(true);

        const response =
          await fetch(
            `${API_URL}/api/transactions/udhaar`,
            {
              method: "POST",

              headers:
                authHeaders(),

              body:
                JSON.stringify({
                  customerId:
                    fastCustomer._id,

                  productId:
                    fastProduct._id,

                  quantity,

                  note:
                    fastNote.trim(),
                }),
            }
          );

        const data =
          await response.json();

        if (!response.ok) {
          alert(
            data.message ||
              "Udhaar add nahi hua."
          );

          return;
        }

        await Promise.all([
          fetchCustomers(),
          fetchProducts(),
          fetchTransactions(),
        ]);

        const customerName =
          fastCustomer.name;

        const productName =
          fastProduct.name;

        const amount =
          fastTotal;

        resetFastEntry();

        alert(
          `${customerName} → ${productName} ₹${amount} udhaar add ho gaya!`
        );
      } catch (error) {
        console.log(error);

        alert(
          "Fast entry failed."
        );
      } finally {
        setFastSaving(false);
      }
    };

  // =========================================================
  // CALCULATIONS
  // =========================================================

  const totalUdhaar =
    customers.reduce(
      (total, customer) =>
        total +
        Number(
          customer.balance || 0
        ),
      0
    );

  const totalStock =
    products.reduce(
      (total, product) =>
        total +
        Number(
          product.stock || 0
        ),
      0
    );

  const lowStockCount =
    products.filter(
      (product) =>
        Number(
          product.stock || 0
        ) <= 5
    ).length;

  const today =
    new Date().toDateString();

  const receivedToday =
    transactions
      .filter(
        (transaction) =>
          transaction.type ===
            "PAYMENT" &&
          new Date(
            transaction.createdAt
          ).toDateString() ===
            today
      )
      .reduce(
        (total, transaction) =>
          total +
          Number(
            transaction.amount ||
              0
          ),
        0
      );

  const addedToday =
    transactions
      .filter(
        (transaction) =>
          transaction.type ===
            "UDHAAR" &&
          new Date(
            transaction.createdAt
          ).toDateString() ===
            today
      )
      .reduce(
        (total, transaction) =>
          total +
          Number(
            transaction.amount ||
              0
          ),
        0
      );

  const formatDate = (date) =>
    new Date(date).toLocaleString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    );

  // =========================================================
  // AUTH SCREEN
  // =========================================================

  if (!token || !shopkeeper) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="auth-logo">
              ख
            </div>

            <div>
              <h1>
                Digital Khata
              </h1>

              <p>
                Smart Udhaar
                Manager
              </p>
            </div>
          </div>

          {authPage ===
            "login" && (
            <>
              <div className="auth-heading">
                <h2>
                  Shopkeeper Login
                </h2>

                <p>
                  Apna shop
                  account login
                  karo.
                </p>
              </div>

              <form
                className="auth-form"
                onSubmit={
                  handleLogin
                }
              >
                <div className="auth-field">
                  <label>
                    Email
                  </label>

                  <input
                    type="email"
                    value={
                      loginForm.email
                    }
                    onChange={(e) =>
                      setLoginForm(
                        {
                          ...loginForm,
                          email:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                    placeholder="Email"
                  />
                </div>

                <div className="auth-field">
                  <label>
                    Password
                  </label>

                  <input
                    type="password"
                    value={
                      loginForm.password
                    }
                    onChange={(e) =>
                      setLoginForm(
                        {
                          ...loginForm,
                          password:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                    placeholder="Password"
                  />
                </div>

                <button
                  className="auth-primary-button"
                  disabled={
                    authLoading
                  }
                >
                  {authLoading
                    ? "Logging in..."
                    : "Login"}
                </button>
              </form>

              <p className="auth-switch">
                New
                shopkeeper?{" "}

                <button
                  type="button"
                  onClick={() =>
                    setAuthPage(
                      "register"
                    )
                  }
                >
                  Create
                  Account
                </button>
              </p>
            </>
          )}

          {authPage ===
            "register" && (
            <>
              <div className="auth-heading">
                <h2>
                  Create Shop
                  Account
                </h2>

                <p>
                  OTP email par
                  aayega.
                </p>
              </div>

              <form
                className="auth-form"
                onSubmit={
                  handleRegister
                }
              >
                <div className="auth-field">
                  <label>
                    Shop Name
                  </label>

                  <input
                    value={
                      registerForm.shopName
                    }
                    onChange={(e) =>
                      setRegisterForm(
                        {
                          ...registerForm,
                          shopName:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                    placeholder="Shop name"
                  />
                </div>

                <div className="auth-field">
                  <label>
                    Owner Name
                  </label>

                  <input
                    value={
                      registerForm.ownerName
                    }
                    onChange={(e) =>
                      setRegisterForm(
                        {
                          ...registerForm,
                          ownerName:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                    placeholder="Owner name"
                  />
                </div>

                <div className="auth-field">
                  <label>
                    Email
                  </label>

                  <input
                    type="email"
                    value={
                      registerForm.email
                    }
                    onChange={(e) =>
                      setRegisterForm(
                        {
                          ...registerForm,
                          email:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                    placeholder="Email"
                  />
                </div>

                <div className="auth-field">
                  <label>
                    Password
                  </label>

                  <input
                    type="password"
                    value={
                      registerForm.password
                    }
                    onChange={(e) =>
                      setRegisterForm(
                        {
                          ...registerForm,
                          password:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                    placeholder="Minimum 6 characters"
                  />
                </div>

                <button
                  className="auth-primary-button"
                  disabled={
                    authLoading
                  }
                >
                  {authLoading
                    ? "Sending OTP..."
                    : "Create Account & Send OTP"}
                </button>
              </form>

              <p className="auth-switch">
                Already have
                account?{" "}

                <button
                  type="button"
                  onClick={() =>
                    setAuthPage(
                      "login"
                    )
                  }
                >
                  Login
                </button>
              </p>
            </>
          )}

          {authPage ===
            "otp" && (
            <>
              <div className="auth-heading">
                <h2>
                  Verify Email
                </h2>

                <p>
                  OTP{" "}
                  <strong>
                    {
                      otpForm.email
                    }
                  </strong>{" "}
                  par bheja hai.
                </p>
              </div>

              <form
                className="auth-form"
                onSubmit={
                  handleVerifyOtp
                }
              >
                <div className="auth-field">
                  <label>
                    6 Digit OTP
                  </label>

                  <input
                    className="otp-input"
                    value={
                      otpForm.otp
                    }
                    maxLength={6}
                    inputMode="numeric"
                    onChange={(e) =>
                      setOtpForm({
                        ...otpForm,

                        otp:
                          e.target.value
                            .replace(
                              /\D/g,
                              ""
                            )
                            .slice(
                              0,
                              6
                            ),
                      })
                    }
                    placeholder="000000"
                  />
                </div>

                <button
                  className="auth-primary-button"
                  disabled={
                    authLoading
                  }
                >
                  {authLoading
                    ? "Verifying..."
                    : "Verify OTP"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  }

  // =========================================================
  // SHOP INITIALS
  // =========================================================

  const shopInitials =
    (
      shopkeeper.shopName ||
      "Shop"
    )
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((word) =>
        word
          .charAt(0)
          .toUpperCase()
      )
      .join("");

  // =========================================================
  // MAIN UI
  // =========================================================

  return (
    <div className="app">
      {/* SIDEBAR */}

      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">
            ख
          </div>

          <div>
            <h2>
              {shopkeeper.shopName}
            </h2>

            <p>
              Digital Khata
            </p>
          </div>
        </div>

        <nav className="nav-menu">
          <p className="menu-title">
            MAIN MENU
          </p>

          {menuItems.map(
            (item) => (
              <button
                key={
                  item.name
                }
                className={
                  activeMenu ===
                    item.name ||
                  (activeMenu ===
                    "Customer Khata" &&
                    item.name ===
                      "Customers")
                    ? "nav-item active"
                    : "nav-item"
                }
                onClick={() => {
                  setActiveMenu(
                    item.name
                  );

                  if (
                    item.name !==
                    "Customers"
                  ) {
                    setSelectedCustomer(
                      null
                    );
                  }
                }}
              >
                <span className="nav-icon">
                  {item.icon}
                </span>

                {item.name}
              </button>
            )
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="shop-profile">
            <div className="shop-avatar">
              {shopInitials ||
                "SH"}
            </div>

            <div>
              <h4>
                {
                  shopkeeper.shopName
                }
              </h4>

              <p>
                {
                  shopkeeper.ownerName
                }
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN */}

      <main className="main-content">
        <header className="top-header">
          <div>
            <h1>
              {activeMenu}
            </h1>

            <p>
              {activeMenu ===
              "Fast Entry"
                ? "Customer aur product search karke seconds mein udhaar add karo."
                : `Manage ${shopkeeper.shopName}`}
            </p>
          </div>

          <div className="header-actions">
            <button
              className="logout-button"
              onClick={
                handleLogout
              }
            >
              Logout
            </button>

            <button
              className="add-customer-button"
              onClick={openAddCustomer}
            >
              ＋ Add Customer
            </button>
          </div>
        </header>

        {/* ================================================= */}
        {/* DASHBOARD */}
        {/* ================================================= */}

        {activeMenu ===
          "Dashboard" && (
          <>
            <section className="welcome-card">
              <div>
                <p className="welcome-small">
                  WELCOME BACK 👋
                </p>

                <h2>
                  {
                    shopkeeper.shopName
                  }
                </h2>

                <p>
                  Aaj ka shop
                  overview.
                </p>
              </div>

              <button
                className="voice-button"
                onClick={() =>
                  setActiveMenu(
                    "Fast Entry"
                  )
                }
              >
                ⚡

                <span>
                  <strong>
                    Fast Entry
                  </strong>

                  <small>
                    Add udhaar
                    quickly
                  </small>
                </span>
              </button>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top">
                  <span className="stat-icon">
                    👥
                  </span>
                </div>

                <p>
                  Total Customers
                </p>

                <h2>
                  {loading
                    ? "..."
                    : customers.length}
                </h2>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span className="stat-icon">
                    ₹
                  </span>
                </div>

                <p>
                  Total Udhaar
                </p>

                <h2>
                  ₹{totalUdhaar}
                </h2>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span className="stat-icon">
                    ↓
                  </span>
                </div>

                <p>
                  Received Today
                </p>

                <h2>
                  ₹
                  {
                    receivedToday
                  }
                </h2>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span className="stat-icon">
                    ↑
                  </span>
                </div>

                <p>
                  Added Today
                </p>

                <h2>
                  ₹{addedToday}
                </h2>
              </div>
            </section>

            <section className="dashboard-bottom">
              <div className="transactions-card">
                <div className="card-header">
                  <div>
                    <h3>
                      Recent
                      Transactions
                    </h3>

                    <p>
                      Latest shop
                      activity
                    </p>
                  </div>
                </div>

                {transactions.length ===
                0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      ↔
                    </div>

                    <h3>
                      No transactions
                    </h3>
                  </div>
                ) : (
                  <div className="recent-list">
                    {transactions
                      .slice(
                        0,
                        5
                      )
                      .map(
                        (
                          transaction
                        ) => (
                          <div
                            className="recent-row"
                            key={
                              transaction._id
                            }
                          >
                            <div className="recent-info">
                              <strong>
                                {transaction
                                  .customer
                                  ?.name ||
                                  "Customer"}
                              </strong>

                              <small>
                                {
                                  transaction.item
                                }
                              </small>
                            </div>

                            <div className="recent-amount">
                              <strong>
                                {transaction.type ===
                                "UDHAAR"
                                  ? "+"
                                  : "-"}
                                ₹
                                {
                                  transaction.amount
                                }
                              </strong>

                              <small>
                                {formatDate(
                                  transaction.createdAt
                                )}
                              </small>
                            </div>
                          </div>
                        )
                      )}
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* ================================================= */}
        {/* FAST ENTRY */}
        {/* ================================================= */}

        {activeMenu ===
          "Fast Entry" && (
          <section className="customers-page">
            <div className="customers-summary">
              <div>
                <h3>
                  ⚡ Fast Udhaar
                  Entry
                </h3>

                <p>
                  Customer select
                  karo → product
                  select karo →
                  add.
                </p>
              </div>
            </div>

            <form
              onSubmit={
                handleFastUdhaar
              }
              style={{
                background:
                  "white",

                padding: "25px",

                borderRadius:
                  "16px",

                display: "grid",

                gridTemplateColumns:
                  "1fr 1fr",

                gap: "25px",
              }}
            >
              {/* CUSTOMER */}

              <div
                style={{
                  position:
                    "relative",
                }}
              >
                <label>
                  <strong>
                    Customer
                  </strong>
                </label>

                <input
                  type="text"
                  value={
                    fastCustomerSearch
                  }
                  onChange={(e) => {
                    setFastCustomerSearch(
                      e.target
                        .value
                    );

                    setFastCustomer(
                      null
                    );
                  }}
                  placeholder="Customer name ya phone search karo"
                  style={{
                    width: "100%",
                    padding:
                      "14px",
                    marginTop:
                      "8px",
                    border:
                      "1px solid #ddd",
                    borderRadius:
                      "10px",
                    boxSizing:
                      "border-box",
                  }}
                />

                {fastCustomerResults.length >
                  0 && (
                  <div
                    style={{
                      position:
                        "absolute",

                      top: "78px",

                      left: 0,

                      right: 0,

                      background:
                        "white",

                      border:
                        "1px solid #ddd",

                      borderRadius:
                        "10px",

                      zIndex: 20,

                      overflow:
                        "hidden",

                      boxShadow:
                        "0 8px 20px rgba(0,0,0,.1)",
                    }}
                  >
                    {fastCustomerResults.map(
                      (
                        customer
                      ) => (
                        <button
                          type="button"
                          key={
                            customer._id
                          }
                          onClick={() =>
                            selectFastCustomer(
                              customer
                            )
                          }
                          style={{
                            width:
                              "100%",

                            padding:
                              "12px",

                            border:
                              "none",

                            background:
                              "white",

                            textAlign:
                              "left",

                            cursor:
                              "pointer",
                          }}
                        >
                          <strong>
                            {
                              customer.name
                            }
                          </strong>

                          <div>
                            {
                              customer.phone
                            }{" "}
                            • Pending
                            ₹
                            {
                              customer.balance
                            }
                          </div>
                        </button>
                      )
                    )}
                  </div>
                )}

                {fastCustomer && (
                  <div
                    style={{
                      marginTop:
                        "10px",

                      padding:
                        "12px",

                      background:
                        "#f5f7ff",

                      borderRadius:
                        "10px",
                    }}
                  >
                    ✓{" "}
                    <strong>
                      {
                        fastCustomer.name
                      }
                    </strong>

                    <br />

                    Pending: ₹
                    {
                      fastCustomer.balance
                    }
                  </div>
                )}
              </div>

              {/* PRODUCT */}

              <div
                style={{
                  position:
                    "relative",
                }}
              >
                <label>
                  <strong>
                    Product /
                    Item
                  </strong>
                </label>

                <input
                  type="text"
                  value={
                    fastProductSearch
                  }
                  onChange={(e) => {
                    setFastProductSearch(
                      e.target
                        .value
                    );

                    setFastProduct(
                      null
                    );
                  }}
                  placeholder="Product name search karo"
                  style={{
                    width: "100%",
                    padding:
                      "14px",
                    marginTop:
                      "8px",
                    border:
                      "1px solid #ddd",
                    borderRadius:
                      "10px",
                    boxSizing:
                      "border-box",
                  }}
                />

                {fastProductResults.length >
                  0 && (
                  <div
                    style={{
                      position:
                        "absolute",

                      top: "78px",

                      left: 0,

                      right: 0,

                      background:
                        "white",

                      border:
                        "1px solid #ddd",

                      borderRadius:
                        "10px",

                      zIndex: 20,

                      overflow:
                        "hidden",

                      boxShadow:
                        "0 8px 20px rgba(0,0,0,.1)",
                    }}
                  >
                    {fastProductResults.map(
                      (
                        product
                      ) => (
                        <button
                          type="button"
                          key={
                            product._id
                          }
                          onClick={() =>
                            selectFastProduct(
                              product
                            )
                          }
                          style={{
                            width:
                              "100%",

                            padding:
                              "12px",

                            border:
                              "none",

                            background:
                              "white",

                            textAlign:
                              "left",

                            cursor:
                              "pointer",
                          }}
                        >
                          <strong>
                            {
                              product.name
                            }
                          </strong>

                          <div>
                            ₹
                            {
                              product.price
                            }{" "}
                            • Stock{" "}
                            {
                              product.stock
                            }{" "}
                            {
                              product.unit
                            }
                          </div>
                        </button>
                      )
                    )}
                  </div>
                )}

                {fastProduct && (
                  <div
                    style={{
                      marginTop:
                        "10px",

                      padding:
                        "12px",

                      background:
                        "#f5f7ff",

                      borderRadius:
                        "10px",
                    }}
                  >
                    ✓{" "}
                    <strong>
                      {
                        fastProduct.name
                      }
                    </strong>

                    <br />

                    ₹
                    {
                      fastProduct.price
                    }{" "}
                    per{" "}
                    {
                      fastProduct.unit
                    }{" "}
                    • Stock{" "}
                    {
                      fastProduct.stock
                    }
                  </div>
                )}
              </div>

              {/* QUANTITY */}

              <div>
                <label>
                  <strong>
                    Quantity
                  </strong>
                </label>

                <div
                  style={{
                    display:
                      "flex",

                    gap: "10px",

                    marginTop:
                      "8px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setFastQuantity(
                        Math.max(
                          1,
                          Number(
                            fastQuantity
                          ) - 1
                        )
                      )
                    }
                  >
                    −
                  </button>

                  <input
                    type="number"
                    min="1"
                    value={
                      fastQuantity
                    }
                    onChange={(e) =>
                      setFastQuantity(
                        e.target
                          .value
                      )
                    }
                    style={{
                      width:
                        "100px",

                      textAlign:
                        "center",

                      padding:
                        "12px",
                    }}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setFastQuantity(
                        Number(
                          fastQuantity ||
                            0
                        ) + 1
                      )
                    }
                  >
                    +
                  </button>
                </div>
              </div>

              {/* TOTAL */}

              <div>
                <label>
                  <strong>
                    Total Udhaar
                  </strong>
                </label>

                <div
                  style={{
                    fontSize:
                      "32px",

                    fontWeight:
                      "700",

                    marginTop:
                      "10px",
                  }}
                >
                  ₹{fastTotal}
                </div>

                {fastProduct && (
                  <small>
                    ₹
                    {
                      fastProduct.price
                    }{" "}
                    ×{" "}
                    {
                      fastQuantity
                    }
                  </small>
                )}
              </div>

              {/* NOTE */}

              <div
                style={{
                  gridColumn:
                    "1 / -1",
                }}
              >
                <label>
                  <strong>
                    Note
                    (Optional)
                  </strong>
                </label>

                <input
                  type="text"
                  value={
                    fastNote
                  }
                  onChange={(e) =>
                    setFastNote(
                      e.target
                        .value
                    )
                  }
                  placeholder="Optional note"
                  style={{
                    width: "100%",
                    padding:
                      "14px",
                    marginTop:
                      "8px",
                    boxSizing:
                      "border-box",
                  }}
                />
              </div>

              {/* SUBMIT */}

              <div
                style={{
                  gridColumn:
                    "1 / -1",
                }}
              >
                <button
                  type="submit"
                  className="save-customer-button"
                  disabled={
                    fastSaving ||
                    !fastCustomer ||
                    !fastProduct
                  }
                  style={{
                    width: "100%",
                    padding:
                      "16px",
                    fontSize:
                      "17px",
                  }}
                >
                  {fastSaving
                    ? "Adding..."
                    : `⚡ Add ₹${fastTotal} Udhaar`}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* ================================================= */}
        {/* CUSTOMERS */}
        {/* ================================================= */}

        {activeMenu ===
          "Customers" && (
          <section className="customers-page">
            <div className="customers-summary">
              <div>
                <h3>
                  All Customers
                </h3>

                <p>
                  Customer khata
                  manage karo.
                </p>
              </div>

              <div className="customer-count">
                {
                  customers.length
                }{" "}
                Customers
              </div>
            </div>

            {customers.length ===
            0 ? (
              <div className="customer-empty">
                <div className="customer-empty-icon">
                  👥
                </div>

                <h2>
                  No customers
                </h2>

                <button
                  onClick={openAddCustomer}
                >
                  + Add Customer
                </button>
              </div>
            ) : (
              <div className="customer-grid">
                {customers.map(
                  (customer) => (
                    <div
                      className="customer-card"
                      key={
                        customer._id
                      }
                    >
                      <div className="customer-card-top">
                        <div className="customer-avatar">
                          {customer.name
                            .charAt(
                              0
                            )
                            .toUpperCase()}
                        </div>

                        <div>
                          <h3>
                            {
                              customer.name
                            }
                          </h3>

                          <p>
                            📱{" "}
                            {
                              customer.phone
                            }
                          </p>
                        </div>
                      </div>

                      <div className="customer-contact">
                        <p>
                          ✉️{" "}
                          {
                            customer.email
                          }
                        </p>
                      </div>

                      <div className="customer-balance">
                        <div>
                          <span>
                            Outstanding
                          </span>

                          <strong>
                            ₹
                            {
                              customer.balance
                            }
                          </strong>
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "10px" }}>
                        <button type="button" className="edit-product" onClick={() => openEditCustomer(customer)}>
                          Edit
                        </button>
                        <button className="view-khata-button" onClick={() => openCustomerKhata(customer)}>
                          View Khata →
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </section>
        )}

        {/* ================================================= */}
        {/* CUSTOMER KHATA */}
        {/* ================================================= */}

        {activeMenu ===
          "Customer Khata" &&
          selectedCustomer && (
            <section className="khata-page">
              <button
                className="back-button"
                onClick={() =>
                  setActiveMenu(
                    "Customers"
                  )
                }
              >
                ← Back
              </button>

              <div className="khata-profile">
                <div className="khata-customer">
                  <div className="large-avatar">
                    {selectedCustomer.name
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div>
                    <h2>
                      {
                        selectedCustomer.name
                      }
                    </h2>

                    <p>
                      📱{" "}
                      {
                        selectedCustomer.phone
                      }
                    </p>

                    <p>
                      ✉️{" "}
                      {
                        selectedCustomer.email
                      }
                    </p>
                  </div>
                </div>

                <div className="khata-balance">
                  <span>
                    Outstanding
                    Balance
                  </span>

                  <h2>
                    ₹
                    {
                      selectedCustomer.balance
                    }
                  </h2>
                </div>
              </div>

              <div className="khata-actions">
                <button
                  className="udhaar-action"
                  onClick={() => {
                    setFastCustomer(
                      selectedCustomer
                    );

                    setFastCustomerSearch(
                      selectedCustomer.name
                    );

                    setActiveMenu(
                      "Fast Entry"
                    );
                  }}
                >
                  ⚡ Add Udhaar
                </button>

                <button
                  className="payment-action"
                  onClick={() => {
                    if (
                      Number(
                        selectedCustomer.balance
                      ) <= 0
                    ) {
                      alert(
                        "Pending balance nahi hai."
                      );

                      return;
                    }

                    setShowPaymentForm(
                      true
                    );
                  }}
                >
                  ₹ Receive
                  Payment
                </button>
              </div>

              <div className="khata-history">
                <div className="history-header">
                  <div>
                    <h3>
                      Transaction
                      History
                    </h3>
                  </div>
                </div>

                {customerTransactions.length ===
                0 ? (
                  <div className="history-empty">
                    No
                    transactions
                    yet
                  </div>
                ) : (
                  <div className="history-list">
                    {customerTransactions.map(
                      (
                        transaction
                      ) => (
                        <div
                          className="history-row"
                          key={
                            transaction._id
                          }
                        >
                          <div className="history-details">
                            <strong>
                              {
                                transaction.item
                              }
                            </strong>

                            <span>
                              {transaction.type ===
                              "UDHAAR"
                                ? `Qty: ${transaction.quantity}`
                                : "Payment Received"}
                            </span>
                          </div>

                          <div className="history-right">
                            <strong>
                              {transaction.type ===
                              "UDHAAR"
                                ? "+"
                                : "-"}
                              ₹
                              {
                                transaction.amount
                              }
                            </strong>

                            <span>
                              {formatDate(
                                transaction.createdAt
                              )}
                            </span>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

        {/* ================================================= */}
        {/* TRANSACTIONS */}
        {/* ================================================= */}

        {activeMenu ===
          "Transactions" && (
          <section className="all-transactions-page">
            <div className="customers-summary">
              <div>
                <h3>
                  All Transactions
                </h3>

                <p>
                  Complete shop
                  history.
                </p>
              </div>
            </div>

            <div className="transaction-table-card">
              {transactions.map(
                (
                  transaction
                ) => (
                  <div
                    className="transaction-table-row"
                    key={
                      transaction._id
                    }
                  >
                    <div>
                      <strong>
                        {transaction
                          .customer
                          ?.name ||
                          "Customer"}
                      </strong>

                      <span>
                        {
                          transaction.item
                        }
                      </span>
                    </div>

                    <div className="transaction-date">
                      {formatDate(
                        transaction.createdAt
                      )}
                    </div>

                    <div
                      className={
                        transaction.type ===
                        "UDHAAR"
                          ? "table-amount amount-udhaar"
                          : "table-amount amount-payment"
                      }
                    >
                      {transaction.type ===
                      "UDHAAR"
                        ? "+"
                        : "-"}
                      ₹
                      {
                        transaction.amount
                      }
                    </div>
                  </div>
                )
              )}
            </div>
          </section>
        )}

        {/* ================================================= */}
        {/* INVENTORY */}
        {/* ================================================= */}

        {activeMenu ===
          "Inventory" && (
          <section className="inventory-page">
            <div className="inventory-top">
              <div>
                <h3>
                  Shop Inventory
                </h3>

                <p>
                  Products aur
                  stock manage
                  karo.
                </p>
              </div>

              <button
                className="add-product-button"
                onClick={
                  openProductForm
                }
              >
                ＋ Add Product
              </button>
            </div>

            <div className="inventory-stats">
              <div className="inventory-stat-card">
                📦

                <div>
                  <p>
                    Products
                  </p>

                  <h2>
                    {
                      products.length
                    }
                  </h2>
                </div>
              </div>

              <div className="inventory-stat-card">
                📊

                <div>
                  <p>
                    Total Stock
                  </p>

                  <h2>
                    {totalStock}
                  </h2>
                </div>
              </div>

              <div className="inventory-stat-card">
                ⚠️

                <div>
                  <p>
                    Low Stock
                  </p>

                  <h2>
                    {
                      lowStockCount
                    }
                  </h2>
                </div>
              </div>
            </div>

            <div className="inventory-table-card">
              <div className="inventory-table-head">
                <span>
                  Product
                </span>

                <span>
                  Category
                </span>

                <span>
                  Price
                </span>

                <span>
                  Stock
                </span>

                <span>
                  Unit
                </span>

                <span>
                  Actions
                </span>
              </div>

              {products.map(
                (product) => (
                  <div
                    className="inventory-table-row"
                    key={
                      product._id
                    }
                  >
                    <strong>
                      {
                        product.name
                      }
                    </strong>

                    <span>
                      {
                        product.category
                      }
                    </span>

                    <strong>
                      ₹
                      {
                        product.price
                      }
                    </strong>

                    <span>
                      {
                        product.stock
                      }
                    </span>

                    <span>
                      {
                        product.unit
                      }
                    </span>

                    <div className="product-actions">
                      <button
                        className="edit-product"
                        onClick={() =>
                          openEditProduct(
                            product
                          )
                        }
                      >
                        Edit
                      </button>

                      <button
                        className="delete-product"
                        onClick={() =>
                          handleDeleteProduct(
                            product
                          )
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          </section>
        )}
      </main>

      {/* ================================================= */}
      {/* ADD CUSTOMER MODAL */}
      {/* ================================================= */}

      {showCustomerForm && (
        <div className="modal-overlay">
          <div className="customer-modal">
            <div className="modal-header">
              <div>
                <h2>
                  {editingCustomer ? "Edit Customer" : "Add Customer"}
                </h2>
              </div>

              <button
                className="close-modal"
                onClick={resetCustomerModal}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={
                handleAddCustomer
              }
            >
              <div className="form-group">
                <label>
                  Name
                </label>

                <input
                  value={
                    customerForm.name
                  }
                  onChange={(e) =>
                    setCustomerForm(
                      {
                        ...customerForm,
                        name:
                          e.target
                            .value,
                      }
                    )
                  }
                  placeholder="Customer name"
                />
              </div>

              <div className="form-group">
                <label>
                  Phone
                </label>

                <input
                  maxLength={10}
                  value={
                    customerForm.phone
                  }
                  onChange={(e) =>
                    setCustomerForm(
                      {
                        ...customerForm,

                        phone:
                          e.target.value.replace(
                            /\D/g,
                            ""
                          ),
                      }
                    )
                  }
                  placeholder="10 digit phone"
                />
              </div>

              <div className="form-group">
                <label>
                  Email
                </label>

                <input
                  type="email"
                  value={
                    customerForm.email
                  }
                  onChange={(e) =>
                    setCustomerForm(
                      {
                        ...customerForm,
                        email:
                          e.target
                            .value,
                      }
                    )
                  }
                  placeholder="Email"
                  disabled={customerOtpSent && !editingCustomer}
                />
              </div>

              {!editingCustomer && customerOtpSent && (
                <div className="form-group">
                  <label>Customer OTP</label>
                  <input
                    value={customerOtp}
                    maxLength={6}
                    inputMode="numeric"
                    onChange={(e) => setCustomerOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="6 digit OTP"
                  />
                  <small>OTP {customerForm.email} par bheja gaya hai.</small>
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={resetCustomerModal}
                >
                  Cancel
                </button>

                <button
                  className="save-customer-button"
                  disabled={
                    savingCustomer
                  }
                >
                  {savingCustomer
                    ? "Please wait..."
                    : editingCustomer
                    ? "Update Customer"
                    : customerOtpSent
                    ? "Verify OTP & Add"
                    : "Send OTP"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================= */}
      {/* PAYMENT MODAL */}
      {/* ================================================= */}

      {showPaymentForm &&
        selectedCustomer && (
          <div className="modal-overlay">
            <div className="customer-modal">
              <div className="modal-header">
                <div>
                  <h2>
                    Receive
                    Payment
                  </h2>

                  <p>
                    {
                      selectedCustomer.name
                    }
                  </p>
                </div>

                <button
                  className="close-modal"
                  onClick={() =>
                    setShowPaymentForm(
                      false
                    )
                  }
                >
                  ×
                </button>
              </div>

              <form
                onSubmit={
                  handlePayment
                }
              >
                <div className="selected-customer-box">
                  Pending: ₹
                  {
                    selectedCustomer.balance
                  }
                </div>

                <div className="form-group">
                  <label>
                    Amount
                  </label>

                  <input
                    type="number"
                    min="1"
                    max={
                      selectedCustomer.balance
                    }
                    value={
                      paymentForm.amount
                    }
                    onChange={(e) =>
                      setPaymentForm(
                        {
                          ...paymentForm,
                          amount:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>
                    Note
                  </label>

                  <input
                    value={
                      paymentForm.note
                    }
                    onChange={(e) =>
                      setPaymentForm(
                        {
                          ...paymentForm,
                          note:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                  />
                </div>

                <button
                  className="payment-submit-button"
                  disabled={
                    savingTransaction
                  }
                >
                  {savingTransaction
                    ? "Saving..."
                    : "₹ Receive Payment"}
                </button>
              </form>
            </div>
          </div>
        )}

      {/* ================================================= */}
      {/* PRODUCT MODAL */}
      {/* ================================================= */}

      {showProductForm && (
        <div className="modal-overlay">
          <div className="customer-modal">
            <div className="modal-header">
              <h2>
                {editingProduct
                  ? "Edit Product"
                  : "Add Product"}
              </h2>

              <button
                className="close-modal"
                onClick={
                  closeProductForm
                }
              >
                ×
              </button>
            </div>

            <form
              onSubmit={
                handleSaveProduct
              }
            >
              <div className="form-group">
                <label>
                  Product Name
                </label>

                <input
                  value={
                    productForm.name
                  }
                  onChange={(e) =>
                    setProductForm(
                      {
                        ...productForm,
                        name:
                          e.target
                            .value,
                      }
                    )
                  }
                />
              </div>

              <div className="form-group">
                <label>
                  Category
                </label>

                <input
                  value={
                    productForm.category
                  }
                  onChange={(e) =>
                    setProductForm(
                      {
                        ...productForm,
                        category:
                          e.target
                            .value,
                      }
                    )
                  }
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>
                    Price
                  </label>

                  <input
                    type="number"
                    min="0"
                    value={
                      productForm.price
                    }
                    onChange={(e) =>
                      setProductForm(
                        {
                          ...productForm,
                          price:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>
                    Stock
                  </label>

                  <input
                    type="number"
                    min="0"
                    value={
                      productForm.stock
                    }
                    onChange={(e) =>
                      setProductForm(
                        {
                          ...productForm,
                          stock:
                            e
                              .target
                              .value,
                        }
                      )
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label>
                  Unit
                </label>

                <input
                  value={
                    productForm.unit
                  }
                  onChange={(e) =>
                    setProductForm(
                      {
                        ...productForm,
                        unit:
                          e.target
                            .value,
                      }
                    )
                  }
                />
              </div>

              <button
                className="save-customer-button"
                disabled={
                  savingProduct
                }
              >
                {savingProduct
                  ? "Saving..."
                  : editingProduct
                  ? "Update Product"
                  : "Add Product"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;