namespace my.user;
using { cuid } from '@sap/cds/common';

entity Users:cuid{
    username: String(50);
    @assert.format: '^[\w.-]+@[\w.-]+\.[A-Za-z]{2,}$'
    @assert.format.message: 'Provide a valid email address'
    emailId       : String(100);
       
    @assert.format: '^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$'
    @assert.format.message: 'Password must contain uppercase, lowercase, digit and special symbol& be 8+ chars long'
    password      : String(254);
        

    @assert.format: '^[0-9]{10}$'
    @assert.format.message: 'Phone number must be exactly 10 digits'
    phoneNumber   : String(10);
       
    role:Association to Roles;

}
entity Roles:cuid{
    name:String(10);
}

entity Products : cuid {
    name        : String(100);
    description : String(255);
    status      : String enum { pending; approved; rejected};
    createdBy   : Association to Users;
    approvedBy:Association to Users;
    approvedAt: Timestamp;
}