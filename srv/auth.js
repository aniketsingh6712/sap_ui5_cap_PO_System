// const jwt = require("jsonwebtoken");
// const JWT_SECRET = "MY_SUPER_SECRET_KEY";

// module.exports = function () {
//   return (req, res, next) => {

//    if (req.path === "/user/login") return next();
//      const openPaths = [
//       "/",
//       "/index.html",
//       "/favicon.ico",
//       "/login",
//       "/odata/v4/user/login",
//       "/resources",
//       "/webapp",
//       "/$metadata"
//     ];

//     if (openPaths.some(p => req.path.startsWith(p))) {
//       return next();
//     }

//     // ✅ Allow GET $metadata for OData
//     if (req.method === "GET" && req.path.endsWith("$metadata")) {
//       return next();
//     }


//     const authHeader = req.headers.authorization;
//     if (!authHeader) return res.status(401).send("Missing Authorization Header");

//     const token = authHeader.split(" ")[1];
//     if (!token) return res.status(401).send("Token missing");
    
//     try {
//       const decoded = jwt.verify(token, JWT_SECRET);
     
//       req.user = decoded; // attach data to request
//    cds.context = cds.context || {};
//         cds.context.user = new cds.User({
//   id: decoded.ID,           // required
//   roles: decoded.roles,     // must be array
//   attr: {
//     role_ID: decoded.role_ID  // optional attributes
//   }
// });
//       next();
//     } catch (err) {
//       return res.status(401).send("Invalid or expired token");
//     }
//   };
// };
const cds = require("@sap/cds");
const jwt = require("jsonwebtoken");

const JWT_SECRET = "MY_SUPER_SECRET_KEY";

module.exports = function () {
  return (req, res, next) => {
   
    // -----------------------------
    // OPEN ROUTES (NO AUTH)
    // -----------------------------
    if (
      req.path === "/user/login" ||
      req.path.startsWith("/odata/v4/user/login") ||
      (req.method === "GET" && req.path.endsWith("$metadata")) ||
     
      req.path.startsWith("/userorder")
    ) {
      return next();
    }
      


    // -----------------------------
    // AUTH HEADER
    // -----------------------------

    const token = req.cookies?.token;
    
    
    if (!token) return res.status(401).send("Missing authentication token");
  
   

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
     const roles = new Set([
        "authenticated-user",   // REQUIRED by CAP
        ...(decoded.roles || []) // ['admin']
      ]);
      console.log("decoded")
      // -----------------------------
      // 🔑 CAP AUTH CONTEXT
      // -----------------------------
      cds.context = cds.context || {};
      cds.context.user = new cds.User({
        id: decoded.ID,
        roles: Array.from(roles),  
        attr: {
          role_ID: decoded.role_ID
        }
      });
     
      
      
      next();

    } catch (err) {
      return res.status(401).send("Invalid or expired token");
    }
  };
};
