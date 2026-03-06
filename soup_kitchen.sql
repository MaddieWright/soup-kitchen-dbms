-- DROP existing tables (so we can re-run file) 
BEGIN
  FOR t IN (SELECT table_name FROM user_tables) LOOP
    EXECUTE IMMEDIATE 'DROP TABLE "' || t.table_name || '" CASCADE CONSTRAINTS';
  END LOOP;
END;
/

-- Tables for entities/related 
CREATE TABLE Volunteer (
  VolunteerID  VARCHAR2(254) PRIMARY KEY,
  FullName     VARCHAR2(100) NOT NULL,
  Phone        VARCHAR2(20),
  DateJoined   DATE
);

CREATE TABLE RoleAccess (
  Role      VARCHAR2(50) PRIMARY KEY,
  AccessLvl NUMBER(10) NOT NULL CHECK (AccessLvl >= 0)
);

CREATE TABLE StaffMember (
  VolunteerID VARCHAR2(254) PRIMARY KEY,
  Role        VARCHAR2(50) NOT NULL,
  Salary      NUMBER(10,2) CHECK (Salary >= 0),
  CONSTRAINT fk_staff_vol FOREIGN KEY (VolunteerID) REFERENCES Volunteer(VolunteerID) ON DELETE CASCADE,
  CONSTRAINT fk_staff_role FOREIGN KEY (Role) REFERENCES RoleAccess(Role)
);

CREATE TABLE LocationType (
  Type     VARCHAR2(50) PRIMARY KEY,
  Capacity NUMBER(10) NOT NULL CHECK (Capacity >= 0)
);

CREATE TABLE Location (
  Address VARCHAR2(200) PRIMARY KEY,
  Name    VARCHAR2(200) NOT NULL,
  Type    VARCHAR2(50),
  CONSTRAINT fk_loc_type FOREIGN KEY (Type) REFERENCES LocationType(Type)
);

CREATE TABLE Shift (
  ShiftID   NUMBER(10) NOT NULL,
  StartDate DATE NOT NULL,
  StartTime TIMESTAMP NOT NULL,
  EndTime   TIMESTAMP NOT NULL,
  ShiftType VARCHAR2(30),
  LocationAddress VARCHAR2(200) NOT NULL,
  ManagerID       VARCHAR2(254) NOT NULL,
  CONSTRAINT pk_shift PRIMARY KEY (ShiftID, StartDate),
  CONSTRAINT fk_shift_location FOREIGN KEY (LocationAddress) REFERENCES Location(Address),
  CONSTRAINT fk_shift_manager  FOREIGN KEY (ManagerID) REFERENCES StaffMember(VolunteerID),
  CONSTRAINT ck_shift_time CHECK (EndTime > StartTime)
);

CREATE TABLE MealService (
  LocationAddress VARCHAR2(200) NOT NULL,
  ServiceDate     DATE NOT NULL,
  ServiceTime     TIMESTAMP NOT NULL,
  ServiceType     VARCHAR2(30),
  MealType        VARCHAR2(30),
  Servings        NUMBER(10) CHECK (Servings >= 0),
  CONSTRAINT pk_mealservice PRIMARY KEY (LocationAddress, ServiceDate, ServiceTime),
  CONSTRAINT fk_ms_location FOREIGN KEY (LocationAddress) REFERENCES Location(Address) ON DELETE CASCADE
);

CREATE TABLE Attendee (
  AttendeeID NUMBER(10) PRIMARY KEY,
  FullName   VARCHAR2(100) NOT NULL,
  Phone      VARCHAR2(20),
  DOB        DATE
);

CREATE TABLE Donor (
  DonorID   NUMBER(10) PRIMARY KEY,
  FullName  VARCHAR2(100) NOT NULL,
  Phone     VARCHAR2(20),
  DOB       DATE
);

CREATE TABLE Donation (
  ReceiptNum VARCHAR2(30) PRIMARY KEY,
  TypeD      VARCHAR2(30) NOT NULL,
  DateD      DATE NOT NULL,
  Value      NUMBER(10,2) CHECK (Value >= 0),
  DonorID         NUMBER(10) NOT NULL,
  LocationAddress VARCHAR2(200) NOT NULL,
  CONSTRAINT fk_don_donor    FOREIGN KEY (DonorID) REFERENCES Donor(DonorID),
  CONSTRAINT fk_don_location FOREIGN KEY (LocationAddress) REFERENCES Location(Address)
);

CREATE TABLE FoodItem (
  ItemID         NUMBER(10) PRIMARY KEY,
  FoodType       VARCHAR2(50) NOT NULL,
  ExpirationDate DATE,
  Amount         NUMBER(10,2) NOT NULL CHECK (Amount >= 0)
);


-- Tables for Relationships 
-- Works (between Volunteers and Shifts)
CREATE TABLE Works (
  VolunteerID VARCHAR2(254) NOT NULL,
  ShiftID     NUMBER(10) NOT NULL,
  StartDate   DATE NOT NULL,
  CONSTRAINT pk_works PRIMARY KEY (VolunteerID, ShiftID, StartDate),
  CONSTRAINT fk_works_vol   FOREIGN KEY (VolunteerID) REFERENCES Volunteer(VolunteerID) ON DELETE CASCADE,
  CONSTRAINT fk_works_shift FOREIGN KEY (ShiftID, StartDate) REFERENCES Shift(ShiftID, StartDate) ON DELETE CASCADE
);

-- Attendee (between Attendee and MealService)
CREATE TABLE Attended (
  AttendeeID      NUMBER(10) NOT NULL,
  LocationAddress VARCHAR2(200) NOT NULL,
  ServiceDate     DATE NOT NULL,
  ServiceTime     TIMESTAMP NOT NULL,
  CONSTRAINT pk_attended PRIMARY KEY (AttendeeID, LocationAddress, ServiceDate, ServiceTime),
  CONSTRAINT fk_att_attendee  FOREIGN KEY (AttendeeID) REFERENCES Attendee(AttendeeID) ON DELETE CASCADE,
  CONSTRAINT fk_att_mealservice FOREIGN KEY (LocationAddress, ServiceDate, ServiceTime)
    REFERENCES MealService(LocationAddress, ServiceDate, ServiceTime) ON DELETE CASCADE
);

-- Includes (between Donation and FoodItem)
CREATE TABLE Includes (
  ReceiptNum VARCHAR2(30) NOT NULL,
  ItemID     NUMBER(10) NOT NULL,
  CONSTRAINT pk_includes PRIMARY KEY (ReceiptNum, ItemID),
  CONSTRAINT fk_inc_donation FOREIGN KEY (ReceiptNum) REFERENCES Donation(ReceiptNum) ON DELETE CASCADE,
  CONSTRAINT fk_inc_item     FOREIGN KEY (ItemID) REFERENCES FoodItem(ItemID)
);

-- UsedFor (between FoodItem and MealService)
CREATE TABLE UsedFor (
  LocationAddress VARCHAR2(200) NOT NULL,
  ServiceDate     DATE NOT NULL,
  ServiceTime     TIMESTAMP NOT NULL,
  ItemID          NUMBER(10) NOT NULL,
  CONSTRAINT pk_usedfor PRIMARY KEY (LocationAddress, ServiceDate, ServiceTime, ItemID),
  CONSTRAINT fk_uf_mealservice FOREIGN KEY (LocationAddress, ServiceDate, ServiceTime)
    REFERENCES MealService(LocationAddress, ServiceDate, ServiceTime) ON DELETE CASCADE,
  CONSTRAINT fk_uf_item FOREIGN KEY (ItemID) REFERENCES FoodItem(ItemID)
);


-- Insert 5 for each table 
-- so output isnt ugly and unreadable 
SET DEFINE OFF;
-- Volunteer (5)

INSERT INTO Volunteer (VolunteerID, FullName, Phone, DateJoined) VALUES
('v001', 'Amina Patel', '780-555-0101', DATE '2024-01-10');
INSERT INTO Volunteer VALUES ('v002', 'Noah Kim', '780-555-0102', DATE '2024-02-15');
INSERT INTO Volunteer VALUES ('v003', 'Sofia Garcia', '780-555-0103', DATE '2024-03-20');
INSERT INTO Volunteer VALUES ('v004', 'Liam O''Brien', '780-555-0104', DATE '2024-04-05');
INSERT INTO Volunteer VALUES ('v005', 'Maya Chen', '780-555-0105', DATE '2024-05-12');

-- RoleAccess (5)
INSERT INTO RoleAccess (Role, AccessLvl) VALUES ('Manager', 3);
INSERT INTO RoleAccess (Role, AccessLvl) VALUES ('Coordinator', 2);
INSERT INTO RoleAccess (Role, AccessLvl) VALUES ('Cook', 1);
INSERT INTO RoleAccess (Role, AccessLvl) VALUES ('Server', 1);
INSERT INTO RoleAccess (Role, AccessLvl) VALUES ('Inventory', 2);

-- StaffMember (5)
INSERT INTO StaffMember (VolunteerID, Role, Salary) VALUES ('v001', 'Manager', 55000);
INSERT INTO StaffMember (VolunteerID, Role, Salary) VALUES ('v002', 'Coordinator', 42000);
INSERT INTO StaffMember (VolunteerID, Role, Salary) VALUES ('v003', 'Cook', 38000);
INSERT INTO StaffMember (VolunteerID, Role, Salary) VALUES ('v004', 'Server', 36000);
INSERT INTO StaffMember (VolunteerID, Role, Salary) VALUES ('v005', 'Inventory', 40000);

-- LocationType (5)
INSERT INTO LocationType (Type, Capacity) VALUES ('Kitchen', 60);
INSERT INTO LocationType (Type, Capacity) VALUES ('DiningHall', 120);
INSERT INTO LocationType (Type, Capacity) VALUES ('MobileUnit', 40);
INSERT INTO LocationType (Type, Capacity) VALUES ('Warehouse', 25);
INSERT INTO LocationType (Type, Capacity) VALUES ('CommunityCenter', 90);

-- Location (5)
INSERT INTO Location (Address, Name, Type) VALUES
('101 Hope St', 'Hope Kitchen', 'Kitchen');
INSERT INTO Location VALUES ('202 Care Ave', 'Downtown Dining', 'DiningHall');
INSERT INTO Location VALUES ('303 Unity Rd', 'Mobile Van 1', 'MobileUnit');
INSERT INTO Location VALUES ('404 Supply Blvd', 'Main Warehouse', 'Warehouse');
INSERT INTO Location VALUES ('505 Peace Ln', 'Northside Community Center', 'CommunityCenter');

-- Shift (5)
INSERT INTO Shift
(ShiftID, StartDate, StartTime, EndTime, ShiftType, LocationAddress, ManagerID)
VALUES
(1, DATE '2026-03-01',
 TIMESTAMP '2026-03-01 08:00:00', TIMESTAMP '2026-03-01 12:00:00',
 'Breakfast Prep', '101 Hope St', 'v001');

INSERT INTO Shift VALUES
(2, DATE '2026-03-01',
 TIMESTAMP '2026-03-01 11:00:00', TIMESTAMP '2026-03-01 15:00:00',
 'Lunch Service', '202 Care Ave', 'v001');

INSERT INTO Shift VALUES
(3, DATE '2026-03-02',
 TIMESTAMP '2026-03-02 07:00:00', TIMESTAMP '2026-03-02 11:00:00',
 'Inventory & Prep', '404 Supply Blvd', 'v005');

INSERT INTO Shift VALUES
(4, DATE '2026-03-02',
 TIMESTAMP '2026-03-02 16:00:00', TIMESTAMP '2026-03-02 20:00:00',
 'Dinner Service', '505 Peace Ln', 'v002');

INSERT INTO Shift VALUES
(5, DATE '2026-03-03',
 TIMESTAMP '2026-03-03 09:00:00', TIMESTAMP '2026-03-03 13:00:00',
 'Mobile Outreach', '303 Unity Rd', 'v002');

-- MealService (5)
INSERT INTO MealService
(LocationAddress, ServiceDate, ServiceTime, ServiceType, MealType, Servings)
VALUES
('202 Care Ave', DATE '2026-03-01', TIMESTAMP '2026-03-01 12:00:00',
 'Dine-in', 'Lunch', 85);

INSERT INTO MealService VALUES
('505 Peace Ln', DATE '2026-03-02', TIMESTAMP '2026-03-02 18:00:00',
 'Dine-in', 'Dinner', 70);

INSERT INTO MealService VALUES
('101 Hope St', DATE '2026-03-01', TIMESTAMP '2026-03-01 09:00:00',
 'Prep', 'Breakfast', 50);

INSERT INTO MealService VALUES
('303 Unity Rd', DATE '2026-03-03', TIMESTAMP '2026-03-03 11:30:00',
 'Mobile', 'Lunch', 35);

INSERT INTO MealService VALUES
('202 Care Ave', DATE '2026-03-03', TIMESTAMP '2026-03-03 18:00:00',
 'Dine-in', 'Dinner', 95);

-- Attendee (5)
INSERT INTO Attendee (AttendeeID, FullName, Phone, DOB) VALUES
(1001, 'Jordan Smith', '780-555-0201', DATE '1990-06-14');
INSERT INTO Attendee VALUES (1002, 'Riley Nguyen', '780-555-0202', DATE '1985-11-02');
INSERT INTO Attendee VALUES (1003, 'Casey Johnson', '780-555-0203', DATE '2001-01-23');
INSERT INTO Attendee VALUES (1004, 'Taylor Brown', '780-555-0204', DATE '1978-09-09');
INSERT INTO Attendee VALUES (1005, 'Morgan Lee', '780-555-0205', DATE '1995-03-30');

-- Donor (5)
INSERT INTO Donor (DonorID, FullName, Phone, DOB) VALUES
(2001, 'Evergreen Grocers', '780-555-0301', DATE '1980-01-01');
INSERT INTO Donor VALUES (2002, 'Sunrise Bakery', '780-555-0302', DATE '1992-05-12');
INSERT INTO Donor VALUES (2003, 'Harper Williams', '780-555-0303', DATE '1988-08-08');
INSERT INTO Donor VALUES (2004, 'Community Fund', '780-555-0304', DATE '1975-03-15');
INSERT INTO Donor VALUES (2005, 'Oasis Farms', '780-555-0305', DATE '1999-12-25');

-- Donation (5)
INSERT INTO Donation
(ReceiptNum, TypeD, DateD, Value, DonorID, LocationAddress)
VALUES
('R-10001', 'Food', DATE '2026-02-25', 250.00, 2001, '404 Supply Blvd');

INSERT INTO Donation VALUES
('R-10002', 'Food', DATE '2026-02-27', 180.00, 2002, '101 Hope St');

INSERT INTO Donation VALUES
('R-10003', 'Cash', DATE '2026-03-01', 500.00, 2004, '202 Care Ave');

INSERT INTO Donation VALUES
('R-10004', 'Food', DATE '2026-03-02', 320.00, 2005, '404 Supply Blvd');

INSERT INTO Donation VALUES
('R-10005', 'Cash', DATE '2026-03-03', 150.00, 2003, '505 Peace Ln');

-- FoodItem (5)
INSERT INTO FoodItem (ItemID, FoodType, ExpirationDate, Amount) VALUES
(3001, 'Rice (kg)', DATE '2026-12-31', 25.0);
INSERT INTO FoodItem VALUES (3002, 'Beans (kg)', DATE '2026-10-15', 18.0);
INSERT INTO FoodItem VALUES (3003, 'Chicken (kg)', DATE '2026-03-10', 12.5);
INSERT INTO FoodItem VALUES (3004, 'Carrots (kg)', DATE '2026-03-12', 10.0);
INSERT INTO FoodItem VALUES (3005, 'Bread (loaves)', DATE '2026-03-06', 40.0);

-- Works (5)
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v001', 1, DATE '2026-03-01');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v003', 1, DATE '2026-03-01');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v004', 2, DATE '2026-03-01');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v005', 3, DATE '2026-03-02');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v002', 4, DATE '2026-03-02');

-- Attended (5)
INSERT INTO Attended
(AttendeeID, LocationAddress, ServiceDate, ServiceTime)
VALUES
(1001, '202 Care Ave', DATE '2026-03-01', TIMESTAMP '2026-03-01 12:00:00');

INSERT INTO Attended VALUES
(1002, '202 Care Ave', DATE '2026-03-01', TIMESTAMP '2026-03-01 12:00:00');

INSERT INTO Attended VALUES
(1003, '505 Peace Ln', DATE '2026-03-02', TIMESTAMP '2026-03-02 18:00:00');

INSERT INTO Attended VALUES
(1004, '303 Unity Rd', DATE '2026-03-03', TIMESTAMP '2026-03-03 11:30:00');

INSERT INTO Attended VALUES
(1005, '202 Care Ave', DATE '2026-03-03', TIMESTAMP '2026-03-03 18:00:00');

-- Includes (5)
INSERT INTO Includes (ReceiptNum, ItemID) VALUES ('R-10001', 3001);
INSERT INTO Includes (ReceiptNum, ItemID) VALUES ('R-10001', 3002);
INSERT INTO Includes (ReceiptNum, ItemID) VALUES ('R-10002', 3005);
INSERT INTO Includes (ReceiptNum, ItemID) VALUES ('R-10004', 3003);
INSERT INTO Includes (ReceiptNum, ItemID) VALUES ('R-10004', 3004);

-- UsedFor (5)
INSERT INTO UsedFor (LocationAddress, ServiceDate, ServiceTime, ItemID)
VALUES ('202 Care Ave', DATE '2026-03-01', TIMESTAMP '2026-03-01 12:00:00', 3001);

INSERT INTO UsedFor VALUES
('202 Care Ave', DATE '2026-03-01', TIMESTAMP '2026-03-01 12:00:00', 3002);

INSERT INTO UsedFor VALUES
('505 Peace Ln', DATE '2026-03-02', TIMESTAMP '2026-03-02 18:00:00', 3003);

INSERT INTO UsedFor VALUES
('303 Unity Rd', DATE '2026-03-03', TIMESTAMP '2026-03-03 11:30:00', 3004);

INSERT INTO UsedFor VALUES
('202 Care Ave', DATE '2026-03-03', TIMESTAMP '2026-03-03 18:00:00', 3005);

COMMIT;