sap.ui.define([], () => {
    "use strict";

    return {
        statusText(sStatus) {

            switch (sStatus) {
                case "pending":
                    return "Information";
                case "approved":
                    return "Success";
                case "rejected":
                    return "Warning";
                default:
                    return "Unknown";
            }
        },
        statusClassFormatter: function (sStatus) {
            
            if (sStatus === "approved") {
                return "statusApproved";
            }
            if (sStatus === "pending") {
                return "statusPending";
            }
            if (sStatus === "rejected") {
                return "statusRejected";
            }
            return "";
        }

    };
});