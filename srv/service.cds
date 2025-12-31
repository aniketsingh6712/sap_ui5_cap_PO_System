using {my.user as db} from '../db/schema';

service UserService @(path: '/user') {
     @requires: 'any'
    entity Roles    as projection on db.Roles;
   @requires: 'any'
    @restrict:[
      {
        grant:['CREATE','DELETE','UPDATE'],
        to:['admin']
      },
      {
        grant:['READ'],
        to:['admin','approver','creator']
      }
    ]
    entity Users    as projection on db.Users;

    @restrict: [

        {
            grant: ['CREATE'],
            to   : [
                'admin',
                'creator'
            ]
        },
        {
            grant: ['UPDATE'],
            to   : [
                'admin',
                'creator'
            ],
            where: 'createdBy_ID = $user.id'
        },
        {
            grant: ['DELETE'],
            to   : ['admin']
        },
        // Admin → only sees products they created
        {
            grant: ['READ'],
            to   : ['admin'],
            where: 'createdBy_ID = $user.id'
        },

        // Creator → only sees products they created
        {
            grant: ['READ'],
            to   : ['creator'],
            where: 'createdBy_ID = $user.id'
        },

        // Approver → sees only pending products (regardless of who created)
        {
            grant: ['READ'],
            to   : ['approver'],
            where: 'status = ''pending'''
        }
    ]
    entity Products as
        projection on db.Products {
            *,

            approvedBy @cds.api.ignore,
            approvedAt @cds.api.ignore
        }

    @requires: 'any'
    @readonly
    action   login(email: String, password: String) returns Users;

    @requires: 'approver'
    action   approveProduct(productID: UUID)        returns {
        message   : String;
        productID : UUID;
    };

    @requires: 'approver'
    function showProducts() returns many UserService.Products;


    function showApproveOrRejected() returns many UserService.Products;

    @requires: 'approver'
    action RejectProduct(productID:UUID) returns{
        message:String;
        productID:UUID;
    }

}
