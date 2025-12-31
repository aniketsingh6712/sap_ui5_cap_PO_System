const cds = require("@sap/cds");
const jwt=require("jsonwebtoken")
const bcrypt = require("bcryptjs");
const { SELECT } = require("@sap/cds/lib/ql/cds-ql");
const { message } = require("@sap/cds/lib/log/cds-error");
const JWT_SECRET = "MY_SUPER_SECRET_KEY"; // ← put in env later

module.exports = cds.service.impl(async function () {
  const { Users, Products } = this.entities;
   this.before("READ", Users, req => {
 
  if (!req.user) return req.error(401);

  if (req.user.is("admin")) return;

  req.query.where({ ID: req.user.id });
});


  //login email validation
  this.before("login", (req) => {
    const { email } = req.data;

    if (!email) {
      req.error(400, "Email is required.");
    }

    const emailRegex = /^[\w.-]+@[\w.-]+\.[A-Za-z]{2,}$/;

    if (!emailRegex.test(email)) {
      req.error(400, "Invalid email format.");
    }

    // If valid → login continues automatically
  });

  //hashing password
  this.before("CREATE", Users, async (req) => {
    if (req.user.is("admin")) {
      return req.error(403, "Only admin allowed");
    }
    
    if (req.data.password) {
      const hashed = await bcrypt.hash(req.data.password, 10);
      req.data.password = hashed;
    }
  });

  // LOGIN ACTION
  this.on("login", async (req) => {
    const { email, password } = req.data;
    const roles = { 1: "admin", 2: "creator", 3: "approver" };
    if (!email || !password) {
      return req.error(400, "Email and password are required.");
    }

    // Find user
    const user = await SELECT.one.from(Users).where({ emailId: email });

    if (!user) return req.error(401, "Invalid email or password");

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return req.error(401, "Invalid email or password");
    const { res } = req.http;
    // Create JWT Token
    const token = jwt.sign(
      {
        ID: user.ID,
        role_ID: user.role_ID,
        roles: [roles[user.role_ID]],
      },
      JWT_SECRET,
      { expiresIn: "2h" }
    );
    res.cookie("token", token, {
      httpOnly: true, // JS cannot access → secure
      secure: false, // true in production (HTTPS)
      sameSite: "Strict",
      maxAge: 2 * 60 * 60 * 1000, // 2 hours
    });

    return {
      message: "Login successful",
      token,
      user: {
        ID: user.ID,
        username: user.username,
        emailId: user.emailId,
        role_ID: user.role_ID,
      },
    };
  });

  //---------------------------
  //  CREATE PRODUCT AUTHORIZATION
  //---------------------------
  this.before("CREATE", Products, async (req) => {
    const role_ID = req.user.attr.role_ID; // assigned by auth.js

    // Only admin (1) or creator (2)
    if (!["1", "2"].includes(role_ID)) {
      req.error(403, "Only admin and creator can create products.");
    }

    // Auto-set createdBy
    req.data.createdBy_ID = req.user.id;
    req.data.status = "pending";
  });

  //---------------------------
  //  APPROVE PRODUCT ACTION
  //---------------------------
  this.on("approveProduct", async (req) => {
    if (!req.user.is("creator") && req.user.is("admin")) {
      // approver
      req.error(403, "Does not have permission to approve product");
    }

    const { productID } = req.data;

    const product = await SELECT.one.from(Products).where({ ID: productID });

    if (!product) {
      return req.error(404, "Product not found.");
    }

    // Check already approved
    if (product.status === "approved") {
      return { message: "Product is already approved" };
    }

    await UPDATE(Products)
      .set({
        status: "approved",
        approvedBy_ID: req.user.id,
        approvedAt: new Date(),
      })
      .where({ ID: productID });

    return { message: "Product approved successfully", productID };
  });

  //  ------------------------------- update product
  this.before("UPDATE", Products, async (req) => {
    const userID = req.user.id;
   
    const product = await SELECT.one.from(Products).where({ID:req.data.ID});

    if (!product) req.error(404, "Product not found");

    // Admin can edit any product
    if (req.user.is("admin")) return;

    // Creator can only edit their own products
    if (req.user.is("creator")) {
      if (product.createdBy_ID !== userID) {
        return req.error(403, "Creators can modify only their own products.");
      }
    }

    // Approver cannot edit products
    if (req.user.is("approver")) {
      return req.error(403, "Approvers cannot modify products.");
    }
  });


  //show the product
  this.on("showProducts", async (req) => {
    // Fetch products waiting for approval
    const results = await tx.run(SELECT.from(Products).where({ status: "pending" }));

    if (!results.length) {
      return req.reject(404, "No pending products");
    }

    return results;
  });
  
this.on("showApproveOrRejected", async (req) => {
  const tx = cds.transaction(req);

  // Approver → products approved by them
  if (req.user.is("approver")) {
    return await tx.run(
      SELECT.from(Products)
        .where({ approvedBy_ID: req.user.id })
    );
  }

  // Others → products created by them
  return await tx.run(
    SELECT.from(Products)
      .where({ createdBy_ID: req.user.id ,
        status: { in: ["approved", "rejected"] }
      })
  );

});


 

  //Reject the product
  this.on("RejectProduct", async (req) => {
    if (!req.user.is("creator") && req.user.is("admin")) {
      // approver
      req.error(403, "Does not have permission to approve product");
    }

    const { productID } = req.data;

    const product = await SELECT.one.from(Products).where({ ID: productID });

    if (!product) {
      return req.error(404, "Product not found.");
    }

    // Check already approved
    if (product.status === "approved" ||product.status === "Rejected") {
      return { message: "Product is already approved/rejected" };
    }

    await UPDATE(Products)
      .set({
        status: "rejected",
        approvedBy_ID: req.user.id,
        approvedAt: new Date(),
      })
      .where({ ID: productID });

    return { message: "Product approved successfully", productID };
  });

  

});
