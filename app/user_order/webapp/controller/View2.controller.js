
sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "../utils/api",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/ui/core/Fragment",
  "../formatter/Status",
  "sap/ui/core/routing/History"

], (Controller, JSONModel, api, Filter, FilterOperator, Fragment, Status, History) => {
  "use strict";

  return Controller.extend("userorder.controller.View2", {
    formatter: Status,
    async onInit() {
      const oRouter = this.getOwnerComponent().getRouter();

      oRouter
        .getRoute("UserDashboard")
        .attachPatternMatched(this._onRouteMatched, this);
    },

    async _loadUsers() {
      try {
        const res = await api.apiFetch("/user/Users");

        if (!res.ok) {
          throw new Error("Failed to load users");
        }

        const data = await res.json();
        const users = data.value || [];

        this.getView().getModel("users").setData({
          users,
          me: users[0] || {}
        });

      } catch (e) {
        console.error(e);
      }
    },

    async _loadPurchaseOrders() {
      try {
        const res = await api.apiFetch("/user/Products");

        if (!res.ok) {
          throw new Error("Failed to load purchase orders");
        }

        const data = await res.json();

        // OData V4 → data.value
        let orders = data.value || [];
        orders = orders.filter(order => order.status === "pending");

        this.getView().getModel("poList").setProperty("/orders", orders);

      } catch (err) {
        console.error(err);
      }
    },


    // load Approve or rejected Pos
    async _loadApproveOrRejctedPos() {
      try {
        const res = await api.apiFetch("/user/showApproveOrRejected");

        if (!res.ok) {
          throw new Error("Failed to load purchase orders");
        }

        const data = await res.json();

        // OData V4 → data.value
        const orders = data.value || [];

        this.getView().getModel("poList").setProperty("/approveOrrejcted", orders);

      } catch (err) {
        console.error(err);
      }
    }
    ,
    async _onRouteMatched() {
      // -----------------------
      // UPDATE AUTH MODEL
      // -----------------------
      const role = sessionStorage.getItem("userRole");

      let oAuthModel = this.getView().getModel("auth");
      if (!oAuthModel) {
        oAuthModel = new JSONModel();
        this.getView().setModel(oAuthModel, "auth");
      }

      oAuthModel.setData({
        isApprover: role === "3",
        isAdmin: role === "1"
      });


      // -----------------------
      // RESET USERS MODEL (IMPORTANT)
      // -----------------------
      this.getView().setModel(
        new JSONModel({
          users: [],
          me: {}
        }),
        "users"
      );
      this.getView().setModel(
        new JSONModel({
          ID: null,
          name: "",
          description: "",
          status: ""

        }),
        "po"
      )

      this.getView().setModel(
        new JSONModel({
          orders: []   // list of PO orders
        }),
        "poList"
      );


      // -----------------------
      // LOAD FRESH DATA
      // -----------------------
      await this._loadUsers();
      await this._loadPurchaseOrders();
      await this._loadApproveOrRejctedPos();
      this.hideAllPanel();
      this.byId("userInfo").setVisible(true);
    }
    ,

    //navback button
    onNavBack: function () {
      const oHistory = History.getInstance();
      const sPreviousHash = oHistory.getPreviousHash();
      if (sPreviousHash !== undefined) {
        sessionStorage.clear();

        this.getView().setModel(null, "users");
        this.getView().setModel(null, "auth");
        window.history.go(-1);
      }
      else {
        
        var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
        oRouter.navTo("RouteView1", {}, true);
      }


    },
    onCollapseExpandPress() {
      const oSideNavigation = this.byId("sideNavigation"),
        bExpanded = oSideNavigation.getExpanded();

      oSideNavigation.setExpanded(!bExpanded);
    },

    //change view
    changeView: function (oEvent) {
      this.hideAllPanel();
      var text = oEvent.getSource().getText();
      if (text === "User") this.byId("userInfo").setVisible(true);
      else if (text === "Create Purchase Order") this.byId("createPos").setVisible(true);
      else if (text === "Created Purchase Order") this.byId("PurchaseOrder").setVisible(true);
      else if (text === "Pending Purchase Orders") this.byId("PendingPos").setVisible(true);
      else if (text === "Approved/Rejected Purchase Order") this.byId("ApproveOrRejctedPos").setVisible(true);
      else this.byId("Nothing").setVisible(true);


    }
    ,

    //hide all the panel
    hideAllPanel: function () {
      const oUserInfo = this.byId("userInfo");
      const oCreatePos = this.byId("createPos");
      const nothing = this.byId("Nothing");
      const PurchaseOrder = this.byId("PurchaseOrder");
      const PendingPos = this.byId("PendingPos");
      const ApproveOrRejectedPos = this.byId("ApproveOrRejctedPos");
      oUserInfo && oUserInfo.setVisible(false);
      oCreatePos && oCreatePos.setVisible(false);
      nothing && nothing.setVisible(false);
      PurchaseOrder && PurchaseOrder.setVisible(false);
      PendingPos && PendingPos.setVisible(false);
      ApproveOrRejectedPos && ApproveOrRejectedPos.setVisible(false);
    },


    /// ============on create/Edit pos
    onSavePO: async function () {
      const oPOModel = this.getView().getModel("po");
      const poData = oPOModel.getData();
      console.log(poData);
      // basic validation
      if (!poData.name) {
        sap.m.MessageToast.show("Product name is required");
        return;
      }

      try {
        let res;

        if (poData.ID) {
          // 🔁 UPDATE (EDIT MODE)
          res = await api.apiFetch(
            `/user/Products(${poData.ID})`,
            {
              method: "PATCH",
              body: JSON.stringify({
                name: poData.name,
                description: poData.description
              })
            }
          );
        } else {
          // ➕ CREATE (NEW MODE)
          res = await api.apiFetch(
            "/user/Products",
            {
              method: "POST",
              body: JSON.stringify({
                name: poData.name,
                description: poData.description
              })
            }
          );
        }

        if (!res.ok) {
          throw new Error("Save failed");
        }

        sap.m.MessageToast.show("Purchase Order saved successfully");

        // reset form
        oPOModel.setData({
          ID: null,
          name: "",
          description: "",
          status: ""
        });

        // refresh list
        await this._loadPurchaseOrders();
        this.byId("createPos").setVisible(false);
        this.byId("PurchaseOrder").setVisible(true);
      } catch (err) {
        console.error(err);
        sap.m.MessageToast.show("Error saving Purchase Order");
      }
    }
    ,

    //action on pos
    ActionOnPos: async function (oEvent) {
      const text = oEvent.getSource().getText();
      const oCtx = oEvent.getSource().getBindingContext("poList");
      const productID = oCtx.getProperty("ID");

      const res = text === "Approve" ? await api.apiFetch("/user/approveProduct", {
        method: "POST",
        body: JSON.stringify({ productID })
      }) : await api.apiFetch("/user/RejectProduct", {
        method: "POST",
        body: JSON.stringify({ productID })
      });

      if (!res.ok) {
        sap.m.MessageToast.show("Approval/Rejection failed");
        return;
      }

      sap.m.MessageToast.show(`${text}ed successfully`);

      // 🔁 AUTO-REFRESH
      await this._loadPurchaseOrders();
      await this._loadApproveOrRejctedPos();

    },


    // search bar
    onFilterPos: function (oEvent) {
      console.log(oEvent);
      // build filter array
      var aFilter = [];
      var sQuery = oEvent.getParameter("query");
      if (sQuery) {
        aFilter.push(new Filter("name", FilterOperator.Contains, sQuery));
      }

      // filter binding
      var oTable = this.byId("ApproveOrRejectedTable");
      var oBinding = oTable.getBinding("items");
      oBinding.filter(aFilter);
    },
    // search bar for created Pos
    onFilterPosCreated: function (oEvent) {
      console.log(oEvent);
      // build filter array
      var aFilter = [];
      var sQuery = oEvent.getParameter("query");
      if (sQuery) {
        aFilter.push(new Filter("name", FilterOperator.Contains, sQuery));
      }

      // filter binding
      var oTable = this.byId("PendingPosTable");
      var oBinding = oTable.getBinding("items");
      oBinding.filter(aFilter);
    },

    // showing delete fragment for Pending Pos
    showDeleteFragment: function () {
      this._oMenuFragment.close();

      if (!this._oDeleteFragment) {
        Fragment.load({
          id: this.getView().getId(),
          name: "userorder.view.Action",
          controller: this   // ✅ correct
        }).then((oDialog) => {
          this._oDeleteFragment = oDialog;
          this.getView().addDependent(this._oDeleteFragment);
          this._oDeleteFragment.open();   // ✅ open AFTER load
        });
      } else {
        this._oDeleteFragment.open();     // ✅ reuse dialog
      }
    },
    //=======close button 
    onCloseDeleteDialog: function () {
      if (this._oSelectedContext.getObject().status === "pending") {
        this._oDeleteFragment.close();
      }
      else {

        this._oApproveOrderDeleteFragment.close();
      }

    },

    //===============our main delete function
    onConfirmDelete: async function () {
      let productStatus;
      try {
        const oData = this._oSelectedContext.getObject();

        productStatus = oData.status;
        const productID = oData.ID;

        const res = await api.apiFetch(
          `/user/Products(${productID})`,
          { method: "DELETE" }
        );

        if (!res.ok) {
          sap.m.MessageToast.show("Failed to delete the Order");
          return;
        }

        sap.m.MessageToast.show(
          `Successfully deleted the order no. ${productID}`
        );

        if (productStatus === "pending") {
          await this._loadPurchaseOrders();
        }
        // 🔄 Refresh list after delete
        else {
          await this._loadApproveOrRejctedPos();
        }


      } catch (err) {
        console.error(err);
        sap.m.MessageToast.show("Something went wrong");
      } finally {

        if (productStatus === "pending") {
          this._oDeleteFragment.close();
        }
        else {
          this._oApproveOrderDeleteFragment.close();

        }

      }
    },

    //Avatar Menu
    onAvatarPressed: function (oEvent) {
      const oButton = oEvent.getSource();

      if (!this._oProfileFragment) {
        Fragment.load({
          id: this.getView().getId(),
          name: "userorder.view.Profile",
          controller: this
        }).then((oPopover) => {
          this._oProfileFragment = oPopover;
          this.getView().addDependent(this._oProfileFragment);
          this._oProfileFragment.openBy(oButton); // ✅ correct
        });
      } else {
        this._oProfileFragment.openBy(oButton); // ✅ reuse
      }
    }
    ,
    //logout
    logout: function () {
      sessionStorage.clear();

      this.getView().setModel(null, "users");
      this.getView().setModel(null, "auth");
      var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
      oRouter.navTo("RouteView1", {}, true);
    },

    // showing delete/edit menu for pending pos
    showMenuFragment: function (oEvent) {

      const oButton = oEvent.getSource();
      const oContext = oButton.getBindingContext("poList");

      this._oSelectedContext = oContext;

      if (!this._oMenuFragment) {
        Fragment.load({
          id: this.getView().getId(),
          name: "userorder.view.Menu",
          controller: this
        }).then((oPopover) => {
          this._oMenuFragment = oPopover;
          this.getView().addDependent(this._oMenuFragment);
          this._oMenuFragment.openBy(oButton); // ✅ correct
        });
      } else {
        this._oMenuFragment.openBy(oButton); // ✅ reuse
      }
    },

    //delete the approved or rejected Pos
    deleteProcessedOrder: function (oEvent) {

      const oButton = oEvent.getSource();
      const oContext = oButton.getBindingContext("poList");

      this._oSelectedContext = oContext;
      if (!this._oApproveOrderDeleteFragment) {
        Fragment.load({
          name: "userorder.view.Action",
          controller: this   // ✅ correct
        }).then((oDialog) => {
          this._oApproveOrderDeleteFragment = oDialog;
          this.getView().addDependent(this._oApproveOrderDeleteFragment);
          this._oApproveOrderDeleteFragment.open();   // ✅ open AFTER load
        });
      } else {
        this._oApproveOrderDeleteFragment.open();     // ✅ reuse dialog
      }
    },


    //on edit handler
    onEditHandler: function () {
      const oData = this._oSelectedContext.getObject();

      this.getView().getModel("po").setData({
        ID: oData.ID,
        name: oData.name,
        description: oData.description,
        status: oData.status
      })

      this.hideAllPanel();
      this.byId("createPos").setVisible(true);

    }




  });
});