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