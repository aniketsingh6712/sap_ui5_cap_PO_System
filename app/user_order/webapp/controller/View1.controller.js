sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast"

], (Controller, JSONModel,MessageToast) => {
    "use strict";

    return Controller.extend("userorder.controller.View1", {
        onInit() {
            const oData = {
                login: {
                    email: "",
                    password: ""
                }
            };
            const oModel = new JSONModel(oData);
            this.getView().setModel(oModel);
        },
        submitFn: async function () {
            const oModel = this.getView().getModel();

            const email = oModel.getProperty("/login/email");
            const password = oModel.getProperty("/login/password");
            if(email==="" || password===""){
                MessageToast.show("Email and Password can't be empty");
                return;
            }
            console.log("email:",email,"Password:",password);
            try {
                const res = await fetch("/user/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ email, password })
                });

                if (!res.ok) {
                    const err = await res.json();
                    sap.m.MessageToast.show(err.error?.message || "Login failed");
                    return;
                }

                const data = await res.json();
                
                // 🔐 SAVE AUTH INFO
                sessionStorage.setItem("authToken", data.token);
                sessionStorage.setItem("userRole", data.user.role_ID);
                sessionStorage.setItem("userId", data.user.ID);
                
                // Navigate after login
                this.getOwnerComponent()
                    .getRouter()
                    .navTo("UserDashboard");

            } catch (e) {
                sap.m.MessageToast.show("Server not reachable");
            }



        }
    });
});