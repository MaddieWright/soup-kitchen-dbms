-- Tables for entities 

-- Create Table for Volunteer 
CREATE TABLE Volunteer (
  VolunteerID  VARCHAR(254) PRIMARY KEY,
  FullName     VARCHAR(100) NOT NULL,
  Phone        VARCHAR(20),  
  DateJoined   DATE
);

-- Create Table for StaffMember (ISA relationship with Volunteer, e.g StaffMember ISA Volunteer) 
CREATE TABLE StaffMember (
  VolunteerID VARCHAR(254) PRIMARY KEY,
  Role        VARCHAR(50) NOT NULL,
  Salary      DECIMAL(10,2) CHECK (Salary >= 0),

  FOREIGN KEY (VolunteerID) REFERENCES Volunteer(VolunteerID)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
    
  FOREIGN KEY (Role) REFERENCES RoleAccess(Role)
    ON DELETE NO ACTION
    ON UPDATE CASCADE
);

CREATE TABLE RoleAccess (
  Role      VARCHAR(50) PRIMARY KEY,
  AccessLvl INT NOT NULL CHECK (AccessLvl >= 0)
);


CREATE TABLE LocationType (
  Type     VARCHAR(50) PRIMARY KEY,
  Capacity INT NOT NULL CHECK (Capacity >= 0)
);


CREATE TABLE Location (
  Address VARCHAR(200) PRIMARY KEY,
  Name    VARCHAR(200) NOT NULL,
  Type    VARCHAR(50),

  FOREIGN KEY (Type) REFERENCES LocationType(Type)
    ON DELETE NO ACTION
    ON UPDATE CASCADE
);


CREATE TABLE Shift (
  ShiftID   INT NOT NULL,
  StartDate DATE NOT NULL,

  StartTime TIME NOT NULL,
  EndTime   TIME NOT NULL,
  ShiftType VARCHAR(30),

  LocationAddress VARCHAR(200) NOT NULL,
  ManagerID    VARCHAR(254) NOT NULL,

  PRIMARY KEY (ShiftID, StartDate),

  FOREIGN KEY (LocationAddress) REFERENCES Location(Address)
    ON DELETE NO ACTION
    ON UPDATE CASCADE,

  FOREIGN KEY (ManagerID) REFERENCES StaffMember(VolunteerID)
    ON DELETE NO ACTION
    ON UPDATE CASCADE,

  CHECK (EndTime > StartTime)
);


CREATE TABLE MealService (
  LocationAddress VARCHAR(200) NOT NULL,
  ServiceDate     DATE NOT NULL,
  ServiceTime     TIME NOT NULL,

  ServiceType VARCHAR(30),
  MealType    VARCHAR(30),
  Servings    INT CHECK (Servings >= 0),

  PRIMARY KEY (LocationAddress, ServiceDate, ServiceTime),

  FOREIGN KEY (LocationAddress) REFERENCES Location(Address)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE TABLE Attendee (
  AttendeeID INT PRIMARY KEY,
  FullName   VARCHAR(100) NOT NULL,
  Phone      VARCHAR(20),
  DOB        DATE
);


CREATE TABLE Donor (
  DonorID   INT PRIMARY KEY,
  FullName  VARCHAR(100) NOT NULL,
  Phone     VARCHAR(20),
  DOB      DATE
);


CREATE TABLE Donation (
  ReceiptNum VARCHAR(30) PRIMARY KEY,

  Type  VARCHAR(30) NOT NULL,
  Date  DATE NOT NULL,
  Value DECIMAL(10,2) CHECK (Value >= 0),

  DonorID         INT NOT NULL,
  LocationAddress VARCHAR(200) NOT NULL,

  FOREIGN KEY (DonorID) REFERENCES Donor(DonorID)
    ON DELETE NO ACTION
    ON UPDATE CASCADE,

  FOREIGN KEY (LocationAddress) REFERENCES Location(Address)
    ON DELETE NO ACTION
    ON UPDATE CASCADE
);

CREATE TABLE FoodItem (
  ItemID         INT PRIMARY KEY,
  FoodType       VARCHAR(50) NOT NULL,
  ExpirationDate DATE,
  Amount         DECIMAL(10,2) NOT NULL CHECK (Amount >= 0)
);

-- Tables for relationships 

-- Works (between Volunteer and Shifts) 
CREATE TABLE Works (
  VolunteerID     VARCHAR(254) NOT NULL,
  ShiftID         INT NOT NULL,
  StartDate       DATE NOT NULL,

  PRIMARY KEY (VolunteerID, ShiftID, StartDate),

  FOREIGN KEY (VolunteerID) REFERENCES Volunteer(VolunteerID)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  FOREIGN KEY (ShiftID, StartDate) REFERENCES Shifts(ShiftID, StartDate)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

-- Attended (between Attendee and MealService) 
CREATE TABLE Attended (
  AttendeeID      INT NOT NULL,
  LocationAddress VARCHAR(200) NOT NULL,
  ServiceDate     DATE NOT NULL,
  ServiceTime     TIME NOT NULL,

  PRIMARY KEY (AttendeeID, LocationAddress, ServiceDate, ServiceTime),

  FOREIGN KEY (AttendeeID) REFERENCES Attendee(AttendeeID)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  FOREIGN KEY (LocationAddress, ServiceDate, ServiceTime)
    REFERENCES MealService(LocationAddress, ServiceDate, ServiceTime)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

-- Includes (between Donation and FoodItem)
CREATE TABLE Includes (
  ReceiptNum VARCHAR(30) NOT NULL,
  ItemID     INT NOT NULL,

  PRIMARY KEY (ReceiptNum, ItemID),

  FOREIGN KEY (ReceiptNum) REFERENCES Donation(ReceiptNum)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  FOREIGN KEY (ItemID) REFERENCES FoodItem(ItemID)
    ON DELETE NO ACTION
    ON UPDATE CASCADE
);

-- UsedFor (between MealService and FoodItem) 
CREATE TABLE UsedFor (
  LocationAddress VARCHAR(200) NOT NULL,
  ServiceDate     DATE NOT NULL,
  ServiceTime     TIME NOT NULL,
  ItemID          INT NOT NULL,

  PRIMARY KEY (LocationAddress, ServiceDate, ServiceTime, ItemID),

  FOREIGN KEY (LocationAddress, ServiceDate, ServiceTime)
    REFERENCES MealService(LocationAddress, ServiceDate, ServiceTime)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  FOREIGN KEY (ItemID) REFERENCES FoodItem(ItemID)
    ON DELETE NO ACTION
    ON UPDATE CASCADE
);

