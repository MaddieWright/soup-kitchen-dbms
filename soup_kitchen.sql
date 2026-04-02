SET DEFINE OFF        -- treat & as literal (prevents sqlplus substitution variable prompts)
WHENEVER SQLERROR CONTINUE  -- continue script execution on error (overrides server exit-on-error)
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
 'Inventory/Prep', '404 Supply Blvd', 'v005');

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

-- ============================================================
-- ADDITIONAL DATA for non-trivial query results
-- ============================================================

-- Additional Volunteers (v006-v013)
INSERT INTO Volunteer VALUES ('v006', 'Alex Torres',      '780-555-0106', DATE '2024-06-01');
INSERT INTO Volunteer VALUES ('v007', 'Priya Singh',      '780-555-0107', DATE '2024-06-15');
INSERT INTO Volunteer VALUES ('v008', 'Marcus Williams',  '780-555-0108', DATE '2024-07-10');
INSERT INTO Volunteer VALUES ('v009', 'Zoe Anderson',     '780-555-0109', DATE '2024-07-20');
INSERT INTO Volunteer VALUES ('v010', 'Ethan Davis',      '780-555-0110', DATE '2024-08-05');
INSERT INTO Volunteer VALUES ('v011', 'Isabella Martinez','780-555-0111', DATE '2024-08-18');
INSERT INTO Volunteer VALUES ('v012', 'Owen Wright',      '780-555-0112', DATE '2024-09-01');
INSERT INTO Volunteer VALUES ('v013', 'Ava Thompson',     '780-555-0113', DATE '2024-09-15');

-- Additional StaffMembers - 2-3 per role so GROUP BY produces non-trivial groups
INSERT INTO StaffMember VALUES ('v006', 'Manager',     60000);
INSERT INTO StaffMember VALUES ('v007', 'Manager',     58000);
INSERT INTO StaffMember VALUES ('v008', 'Cook',        37000);
INSERT INTO StaffMember VALUES ('v009', 'Cook',        39500);
INSERT INTO StaffMember VALUES ('v010', 'Server',      35000);
INSERT INTO StaffMember VALUES ('v011', 'Server',      37500);
INSERT INTO StaffMember VALUES ('v012', 'Coordinator', 50000);
INSERT INTO StaffMember VALUES ('v013', 'Inventory',   41000);

-- Additional Shifts - 5 extra shifts spread across all existing shift types and locations
INSERT INTO Shift VALUES (6,  DATE '2026-03-08', TIMESTAMP '2026-03-08 08:00:00', TIMESTAMP '2026-03-08 12:00:00', 'Breakfast Prep',  '101 Hope St',    'v006');
INSERT INTO Shift VALUES (7,  DATE '2026-03-09', TIMESTAMP '2026-03-09 11:00:00', TIMESTAMP '2026-03-09 15:00:00', 'Lunch Service',   '202 Care Ave',   'v006');
INSERT INTO Shift VALUES (8,  DATE '2026-03-09', TIMESTAMP '2026-03-09 16:00:00', TIMESTAMP '2026-03-09 20:00:00', 'Dinner Service',  '505 Peace Ln',   'v007');
INSERT INTO Shift VALUES (9,  DATE '2026-03-10', TIMESTAMP '2026-03-10 07:00:00', TIMESTAMP '2026-03-10 11:00:00', 'Inventory/Prep','404 Supply Blvd','v013');
INSERT INTO Shift VALUES (10, DATE '2026-03-10', TIMESTAMP '2026-03-10 09:00:00', TIMESTAMP '2026-03-10 13:00:00', 'Mobile Outreach', '303 Unity Rd',   'v001');

COMMIT;

-- Additional Works
-- v001 works all 5 shift types - the one volunteer returned by Division (Query 10)
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v001', 2, DATE '2026-03-01');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v001', 3, DATE '2026-03-02');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v001', 4, DATE '2026-03-02');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v001', 5, DATE '2026-03-03');

-- Other volunteers cover only a subset of shift types (so division is selective)
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v006', 1, DATE '2026-03-01');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v006', 7, DATE '2026-03-09');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v007', 6, DATE '2026-03-08');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v007', 8, DATE '2026-03-09');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v008', 6, DATE '2026-03-08');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v008', 9, DATE '2026-03-10');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v009', 2, DATE '2026-03-01');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v009', 7, DATE '2026-03-09');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v010', 2, DATE '2026-03-01');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v010', 8, DATE '2026-03-09');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v011', 5, DATE '2026-03-03');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v011', 10, DATE '2026-03-10');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v012', 4, DATE '2026-03-02');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v013', 3, DATE '2026-03-02');
INSERT INTO Works (VolunteerID, ShiftID, StartDate) VALUES ('v013', 9, DATE '2026-03-10');

-- Additional MealServices - spread across locations for non-trivial GROUP BY / HAVING (Query 9: locations above avg servings)
INSERT INTO MealService VALUES ('101 Hope St',    DATE '2026-03-08', TIMESTAMP '2026-03-08 09:00:00', 'Prep',    'Breakfast', 45);
INSERT INTO MealService VALUES ('202 Care Ave',   DATE '2026-03-09', TIMESTAMP '2026-03-09 12:00:00', 'Dine-in', 'Lunch',     90);
INSERT INTO MealService VALUES ('505 Peace Ln',   DATE '2026-03-09', TIMESTAMP '2026-03-09 18:00:00', 'Dine-in', 'Dinner',    65);
INSERT INTO MealService VALUES ('303 Unity Rd',   DATE '2026-03-10', TIMESTAMP '2026-03-10 11:30:00', 'Mobile',  'Lunch',     40);

-- Additional Donors - extra donors for non-trivial GROUP BY on Donor + Donation (Query 7: donations grouped by donor)
INSERT INTO Donor VALUES (2006, 'Metro Supermarket',  '780-555-0306', DATE '2001-03-20');
INSERT INTO Donor VALUES (2007, 'City Bakehouse',     '780-555-0307', DATE '1995-07-04');
INSERT INTO Donor VALUES (2008, 'Green Valley Farm',  '780-555-0308', DATE '1988-11-11');
INSERT INTO Donor VALUES (2009, 'Sunshine Deli',      '780-555-0309', DATE '2003-02-14');
INSERT INTO Donor VALUES (2010, 'Northern Foods Co.', '780-555-0310', DATE '1970-09-09');

-- Additional Donations - repeat donors included so Query 7 shows varied donation counts and totals per donor
INSERT INTO Donation VALUES ('R-10006', 'Food', DATE '2026-03-05',  400.00, 2006, '101 Hope St');
INSERT INTO Donation VALUES ('R-10007', 'Cash', DATE '2026-03-06',  750.00, 2007, '202 Care Ave');
INSERT INTO Donation VALUES ('R-10008', 'Food', DATE '2026-03-07',  280.00, 2008, '404 Supply Blvd');
INSERT INTO Donation VALUES ('R-10009', 'Food', DATE '2026-03-08',  175.00, 2009, '303 Unity Rd');
INSERT INTO Donation VALUES ('R-10010', 'Cash', DATE '2026-03-09', 1000.00, 2010, '505 Peace Ln');
INSERT INTO Donation VALUES ('R-10011', 'Food', DATE '2026-03-10',  350.00, 2001, '101 Hope St');
INSERT INTO Donation VALUES ('R-10012', 'Cash', DATE '2026-03-11',  200.00, 2004, '404 Supply Blvd');

-- Additional FoodItems
INSERT INTO FoodItem VALUES (3006, 'Potatoes (kg)',      DATE '2026-04-15', 20.0);
INSERT INTO FoodItem VALUES (3007, 'Canned Tomatoes',    DATE '2027-01-01', 30.0);
INSERT INTO FoodItem VALUES (3008, 'Pasta (kg)',          DATE '2026-11-30', 15.0);
INSERT INTO FoodItem VALUES (3009, 'Onions (kg)',         DATE '2026-04-01', 12.0);
INSERT INTO FoodItem VALUES (3010, 'Cooking Oil (L)',     DATE '2026-08-31',  8.0);

-- Additional Attendees
INSERT INTO Attendee VALUES (1006, 'Sam Rivera',    '780-555-0206', DATE '1983-04-17');
INSERT INTO Attendee VALUES (1007, 'Alex Pham',     '780-555-0207', DATE '1970-12-01');
INSERT INTO Attendee VALUES (1008, 'Dana White',    '780-555-0208', DATE '1997-07-22');
INSERT INTO Attendee VALUES (1009, 'Chris Reyes',   '780-555-0209', DATE '2000-02-08');
INSERT INTO Attendee VALUES (1010, 'Jamie Flores',  '780-555-0210', DATE '1965-10-30');
INSERT INTO Attendee VALUES (1011, 'Quinn Murphy',  '780-555-0211', DATE '1992-06-19');
INSERT INTO Attendee VALUES (1012, 'Avery Nelson',  '780-555-0212', DATE '1988-01-15');
INSERT INTO Attendee VALUES (1013, 'Blake Peterson','780-555-0213', DATE '1975-08-03');
INSERT INTO Attendee VALUES (1014, 'River Scott',   '780-555-0214', DATE '2002-11-25');
INSERT INTO Attendee VALUES (1015, 'Sage Mitchell', '780-555-0215', DATE '1960-05-07');

-- Additional Attended - multiple attendees per service (required for non-trivial GROUP BY on MealService)
INSERT INTO Attended VALUES (1006, '202 Care Ave', DATE '2026-03-01', TIMESTAMP '2026-03-01 12:00:00');
INSERT INTO Attended VALUES (1007, '202 Care Ave', DATE '2026-03-01', TIMESTAMP '2026-03-01 12:00:00');
INSERT INTO Attended VALUES (1008, '202 Care Ave', DATE '2026-03-01', TIMESTAMP '2026-03-01 12:00:00');
INSERT INTO Attended VALUES (1009, '505 Peace Ln', DATE '2026-03-02', TIMESTAMP '2026-03-02 18:00:00');
INSERT INTO Attended VALUES (1010, '505 Peace Ln', DATE '2026-03-02', TIMESTAMP '2026-03-02 18:00:00');
INSERT INTO Attended VALUES (1001, '202 Care Ave', DATE '2026-03-09', TIMESTAMP '2026-03-09 12:00:00');
INSERT INTO Attended VALUES (1011, '202 Care Ave', DATE '2026-03-09', TIMESTAMP '2026-03-09 12:00:00');
INSERT INTO Attended VALUES (1012, '202 Care Ave', DATE '2026-03-09', TIMESTAMP '2026-03-09 12:00:00');
INSERT INTO Attended VALUES (1013, '505 Peace Ln', DATE '2026-03-09', TIMESTAMP '2026-03-09 18:00:00');
INSERT INTO Attended VALUES (1014, '303 Unity Rd', DATE '2026-03-10', TIMESTAMP '2026-03-10 11:30:00');
INSERT INTO Attended VALUES (1015, '303 Unity Rd', DATE '2026-03-10', TIMESTAMP '2026-03-10 11:30:00');

-- Additional Includes (food items in donations)
INSERT INTO Includes VALUES ('R-10006', 3006);
INSERT INTO Includes VALUES ('R-10006', 3007);
INSERT INTO Includes VALUES ('R-10008', 3008);
INSERT INTO Includes VALUES ('R-10008', 3009);
INSERT INTO Includes VALUES ('R-10009', 3010);
INSERT INTO Includes VALUES ('R-10011', 3001);
INSERT INTO Includes VALUES ('R-10011', 3006);

-- Additional UsedFor (food items used in meal services)
INSERT INTO UsedFor VALUES ('101 Hope St',  DATE '2026-03-08', TIMESTAMP '2026-03-08 09:00:00', 3005);
INSERT INTO UsedFor VALUES ('101 Hope St',  DATE '2026-03-08', TIMESTAMP '2026-03-08 09:00:00', 3006);
INSERT INTO UsedFor VALUES ('202 Care Ave', DATE '2026-03-09', TIMESTAMP '2026-03-09 12:00:00', 3001);
INSERT INTO UsedFor VALUES ('202 Care Ave', DATE '2026-03-09', TIMESTAMP '2026-03-09 12:00:00', 3007);
INSERT INTO UsedFor VALUES ('202 Care Ave', DATE '2026-03-09', TIMESTAMP '2026-03-09 12:00:00', 3008);
INSERT INTO UsedFor VALUES ('505 Peace Ln', DATE '2026-03-09', TIMESTAMP '2026-03-09 18:00:00', 3003);
INSERT INTO UsedFor VALUES ('505 Peace Ln', DATE '2026-03-09', TIMESTAMP '2026-03-09 18:00:00', 3009);
INSERT INTO UsedFor VALUES ('303 Unity Rd', DATE '2026-03-10', TIMESTAMP '2026-03-10 11:30:00', 3004);
INSERT INTO UsedFor VALUES ('303 Unity Rd', DATE '2026-03-10', TIMESTAMP '2026-03-10 11:30:00', 3010);

COMMIT;