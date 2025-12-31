const cds = require("@sap/cds");
const auth = require("./auth");
// const {allowRoles}=require("../middleware/role.js")
const cookieParser=require("cookie-parser");
cds.on("bootstrap", app => {
    app.use(cookieParser());
  app.use(auth()); // Add JWT middleware
 

});

module.exports = cds.server;
