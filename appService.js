// database logic layer, which talks directly to oracle. 
// tests DB connection, etc. 
const oracledb = require('oracledb');
const loadEnvFile = require('./utils/envUtil');

const envVariables = loadEnvFile('./.env');

// Database configuration setup. Ensure your .env file has the required database credentials.
const dbConfig = {
    user: envVariables.ORACLE_USER,
    password: envVariables.ORACLE_PASS,
    connectString: `${envVariables.ORACLE_HOST}:${envVariables.ORACLE_PORT}/${envVariables.ORACLE_DBNAME}`,
    poolMin: 1,
    poolMax: 3,
    poolIncrement: 1,
    poolTimeout: 60
};

// initialize connection pool
async function initializeConnectionPool() {
    try {
        await oracledb.createPool(dbConfig);
        console.log('Connection pool started');
    } catch (err) {
        console.error('Initialization error: ' + err.message);
    }
}

async function closePoolAndExit() {
    console.log('\nTerminating');
    try {
        await oracledb.getPool().close(10); // 10 seconds grace period for connections to finish
        console.log('Pool closed');
        process.exit(0);
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
}

initializeConnectionPool();

process
    .once('SIGTERM', closePoolAndExit)
    .once('SIGINT', closePoolAndExit);


// ----------------------------------------------------------
// Wrapper to manage OracleDB actions, simplifying connection handling.
async function withOracleDB(action) {
    let connection;
    try {
        connection = await oracledb.getConnection(); // Gets a connection from the default pool 
        return await action(connection);
    } catch (err) {
        console.error(err);
        throw err;
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (err) {
                console.error(err);
            }
        }
    }
}


// ----------------------------------------------------------
// Core functions for database operations
// Modify these functions, especially the SQL queries, based on your project's requirements and design.
async function testOracleConnection() {
    return await withOracleDB(async (connection) => {
        return true;
    }).catch(() => {
        return false;
    });
}

async function fetchDemotableFromDb() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT * FROM DEMOTABLE');
        return result.rows;
    }).catch(() => {
        return [];
    });
}

async function initiateDemotable() {
    return await withOracleDB(async (connection) => {
        try {
            await connection.execute(`DROP TABLE DEMOTABLE`);
        } catch (err) {
            console.log('Table might not exist, proceeding to create...');
        }

        const result = await connection.execute(`
            CREATE TABLE DEMOTABLE (
                id NUMBER PRIMARY KEY,
                name VARCHAR2(20)
            )
        `);
        return true;
    }).catch(() => {
        return false;
    });
}

async function insertDemotable(id, name) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO DEMOTABLE (id, name) VALUES (:id, :name)`,
            [id, name],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

async function updateNameDemotable(oldName, newName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE DEMOTABLE SET name=:newName where name=:oldName`,
            [newName, oldName],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

async function countDemotable() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT Count(*) FROM DEMOTABLE');
        return result.rows[0][0];
    }).catch(() => {
        return -1;
    });
}

async function fetchVolunteers() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT VolunteerID, FullName, Phone, DateJoined
            FROM Volunteer
            ORDER BY FullName
        `);

        return result.rows;
    }).catch((err) => {
        console.error(err);
        return [];
    });
}

async function insertVolunteer(volunteerID, fullName, phone, dateJoined) {
    return await withOracleDB(async (connection) => {
        const sql = `
            INSERT INTO Volunteer (VolunteerID, FullName, Phone, DateJoined)
            VALUES (:volunteerID, :fullName, :phone, :dateJoined)
        `;

        const binds = {
            volunteerID,
            fullName,
            phone,
            dateJoined: dateJoined ? new Date(dateJoined) : null
        };

        const result = await connection.execute(sql, binds, { autoCommit: true });
        return result.rowsAffected > 0;
    });
}

async function updateVolunteer(volunteerID, fullName, phone) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE Volunteer SET FullName=:fullName, Phone=:phone WHERE VolunteerID=:volunteerID`,
            [fullName, phone, volunteerID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function deleteVolunteer(volunteerID, newManagerID) {
    return await withOracleDB(async (connection) => {
        const normalizedVolunteerID = volunteerID?.trim();
        const normalizedNewManagerID = newManagerID?.trim();

        const volunteerCheck = await connection.execute(
            `SELECT COUNT(*) AS volunteer_count
             FROM Volunteer
             WHERE VolunteerID = :id`,
            { id: normalizedVolunteerID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (volunteerCheck.rows[0].VOLUNTEER_COUNT === 0) {
            return { success: false, message: 'Volunteer not found.' };
        }

        const shiftCheck = await connection.execute(
            `SELECT COUNT(*) AS shift_count
             FROM Shift
             WHERE ManagerID = :id`,
            { id: normalizedVolunteerID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const managesShifts = shiftCheck.rows[0].SHIFT_COUNT > 0;

        if (managesShifts) {
            if (!normalizedNewManagerID) {
                return {
                    success: false,
                    message: 'This volunteer manages shifts. Please choose a staff member to reassign them before deletion.'
                };
            }

            if (normalizedNewManagerID === normalizedVolunteerID) {
                return {
                    success: false,
                    message: 'Replacement manager cannot be the same volunteer being deleted.'
                };
            }

            const staffCheck = await connection.execute(
                `SELECT COUNT(*) AS staff_count
                 FROM StaffMember
                 WHERE VolunteerID = :newManagerID`,
                { newManagerID: normalizedNewManagerID },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            if (staffCheck.rows[0].STAFF_COUNT === 0) {
                return {
                    success: false,
                    message: 'Replacement manager must be an existing staff member.'
                };
            }

            await connection.execute(
                `UPDATE Shift
                 SET ManagerID = :newManagerID
                 WHERE ManagerID = :oldManagerID`,
                {
                    newManagerID: normalizedNewManagerID,
                    oldManagerID: normalizedVolunteerID
                }
            );
        }

        const deleteResult = await connection.execute(
            `DELETE FROM Volunteer
             WHERE VolunteerID = :id`,
            { id: normalizedVolunteerID }
        );

        if (deleteResult.rowsAffected === 0) {
            return { success: false, message: 'Volunteer delete failed.' };
        }

        await connection.commit();
        return { success: true };
    });
}


async function fetchVolunteerRelated(volunteerID) {
    return await withOracleDB(async (connection) => {
        const staffResult = await connection.execute(
            `SELECT VolunteerID, Role, Salary
             FROM StaffMember
             WHERE VolunteerID = :id`,
            { id: volunteerID }
        );

        const worksResult = await connection.execute(
            `SELECT VolunteerID, ShiftID
             FROM Works
             WHERE VolunteerID = :id`,
            { id: volunteerID }
        );

        const managedShiftsResult = await connection.execute(
            `SELECT ShiftID, ManagerID
             FROM Shift
             WHERE ManagerID = :id`,
            { id: volunteerID }
        );

        return {
            staffMember: staffResult.rows.length > 0 ? staffResult.rows[0] : null,
            works: worksResult.rows || [],
            managedShifts: managedShiftsResult.rows || [],
        };
    });
}

async function fetchStaffMembers() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT s.VolunteerID, v.FullName, s.Role, s.Salary
            FROM StaffMember s
            JOIN Volunteer v ON s.VolunteerID = v.VolunteerID
            ORDER BY v.FullName
        `);
        return result.rows;
    }).catch(() => []);
}

async function fetchRoles() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`SELECT Role, AccessLvl FROM RoleAccess ORDER BY Role`);
        return result.rows;
    }).catch(() => []);
}

async function insertStaffMember(volunteerID, role, salary) {
    return await withOracleDB(async (connection) => {
        const volCheck = await connection.execute(
            `SELECT 1 FROM Volunteer WHERE VolunteerID = :id`, [volunteerID]
        );
        if (volCheck.rows.length === 0) {
            throw new Error(`Volunteer ID "${volunteerID}" does not exist.`);
        }
        const roleCheck = await connection.execute(
            `SELECT 1 FROM RoleAccess WHERE Role = :role`, [role]
        );
        if (roleCheck.rows.length === 0) {
            throw new Error(`Role "${role}" does not exist in RoleAccess.`);
        }
        const result = await connection.execute(
            `INSERT INTO StaffMember (VolunteerID, Role, Salary) VALUES (:volunteerID, :role, :salary)`,
            [volunteerID, role, salary != null && salary !== '' ? Number(salary) : null],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    });
}

async function updateStaffMember(volunteerID, role, salary) {
    return await withOracleDB(async (connection) => {
        const roleCheck = await connection.execute(
            `SELECT 1 FROM RoleAccess WHERE Role = :role`, [role]
        );
        if (roleCheck.rows.length === 0) {
            throw new Error(`Role "${role}" does not exist in RoleAccess.`);
        }
        const result = await connection.execute(
            `UPDATE StaffMember SET Role=:role, Salary=:salary WHERE VolunteerID=:volunteerID`,
            [role, salary != null && salary !== '' ? Number(salary) : null, volunteerID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    });
}

async function deleteStaffMember(volunteerID, newManagerID) {
    return await withOracleDB(async (connection) => {
        const normalizedVolunteerID = volunteerID?.trim();
        const normalizedNewManagerID = newManagerID?.trim();

        const staffCheck = await connection.execute(
            `SELECT COUNT(*) AS staff_count
             FROM StaffMember
             WHERE VolunteerID = :id`,
            { id: normalizedVolunteerID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (staffCheck.rows[0].STAFF_COUNT === 0) {
            return { success: false, message: 'Staff member not found.' };
        }

        const shiftCheck = await connection.execute(
            `SELECT COUNT(*) AS shift_count
             FROM Shift
             WHERE ManagerID = :id`,
            { id: normalizedVolunteerID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const managesShifts = shiftCheck.rows[0].SHIFT_COUNT > 0;

        if (managesShifts) {
            if (!normalizedNewManagerID) {
                return {
                    success: false,
                    message: 'This staff member manages shifts. Please choose another staff member to reassign them before deletion.'
                };
            }

            if (normalizedNewManagerID === normalizedVolunteerID) {
                return {
                    success: false,
                    message: 'Replacement manager cannot be the same staff member being deleted.'
                };
            }

            const replacementStaffCheck = await connection.execute(
                `SELECT COUNT(*) AS staff_count
                 FROM StaffMember
                 WHERE VolunteerID = :newManagerID`,
                { newManagerID: normalizedNewManagerID },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            if (replacementStaffCheck.rows[0].STAFF_COUNT === 0) {
                return {
                    success: false,
                    message: 'Replacement manager must be an existing staff member.'
                };
            }

            await connection.execute(
                `UPDATE Shift
                 SET ManagerID = :newManagerID
                 WHERE ManagerID = :oldManagerID`,
                {
                    newManagerID: normalizedNewManagerID,
                    oldManagerID: normalizedVolunteerID
                }
            );
        }

        const deleteResult = await connection.execute(
            `DELETE FROM StaffMember
             WHERE VolunteerID = :id`,
            { id: normalizedVolunteerID }
        );

        if (deleteResult.rowsAffected === 0) {
            return { success: false, message: 'Staff member delete failed.' };
        }

        await connection.commit();
        return { success: true };
    });
}

async function fetchStaffRelated(volunteerID) {
    return await withOracleDB(async (connection) => {
        const managedShiftsResult = await connection.execute(
            `SELECT ShiftID, ManagerID
             FROM Shift
             WHERE ManagerID = :id`,
            { id: volunteerID }
        );

        return {
            managedShifts: managedShiftsResult.rows || [],
        };
    });
}

async function fetchShiftTypes() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT DISTINCT ShiftType FROM Shift WHERE ShiftType IS NOT NULL ORDER BY ShiftType`
        );
        return result.rows.map(r => r[0]);
    }).catch(() => []);
}

// Join: Volunteer + Works + Shift filtered by ShiftType (user input)
async function fetchVolunteersByShiftType(shiftType) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT v.VolunteerID, v.FullName, v.Phone,
                   s.ShiftID, TO_CHAR(s.StartDate, 'YYYY-MM-DD') AS StartDate,
                   s.ShiftType, s.LocationAddress
            FROM Volunteer v
            JOIN Works w ON v.VolunteerID = w.VolunteerID
            JOIN Shift s ON w.ShiftID = s.ShiftID AND w.StartDate = s.StartDate
            WHERE UPPER(s.ShiftType) LIKE UPPER('%' || :shiftType || '%')
            ORDER BY v.FullName
        `, [shiftType]);
        return result.rows;
    }).catch(() => []);
}

// Query 7: GROUP BY - salary stats per role
async function fetchSalaryByRole() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT s.Role,
                   COUNT(*) AS StaffCount,
                   ROUND(AVG(s.Salary), 2) AS AvgSalary,
                   MIN(s.Salary) AS MinSalary,
                   MAX(s.Salary) AS MaxSalary
            FROM StaffMember s
            GROUP BY s.Role
            ORDER BY s.Role
        `);
        return result.rows;
    }).catch(() => []);
}


// Query 8: HAVING - roles with at least minCount staff members
async function fetchRolesWithMinStaff(minCount) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT s.Role,
                   COUNT(*) AS StaffCount,
                   ROUND(AVG(s.Salary), 2) AS AvgSalary
            FROM StaffMember s
            GROUP BY s.Role
            HAVING COUNT(*) >= :minCount
            ORDER BY COUNT(*) DESC
        `, [Number(minCount)]);
        return result.rows;
    }).catch(() => []);
}

async function executeDynamicSelection(tableName, conditions) {

    const allowedTables = ['Volunteers', 'Shifts', 'Donations'];
    const allowedColumns = ['id', 'name', 'role', 'hours_worked', 'status'];
    const allowedOperators = ['=', '!=', '>', '<', '>=', '<=', 'LIKE'];
    const allowedConnectors = ['AND', 'OR'];

    if (!allowedTables.includes(tableName)) {
        throw new Error("Invalid table name provided.");
    }

    let sql = `SELECT * FROM ${tableName}`;
    let binds = [];

    if (conditions && conditions.length > 0) {
        sql += ' WHERE ';

        conditions.forEach((cond, index) => {
            if (!allowedColumns.includes(cond.column)) throw new Error(`Invalid column: ${cond.column}`);
            if (!allowedOperators.includes(cond.operator)) throw new Error(`Invalid operator: ${cond.operator}`);

            sql += `${cond.column} ${cond.operator} :${index + 1} `;

            binds.push(cond.value);

            if (index < conditions.length - 1) {
                const connector = cond.connector?.toUpperCase();
                if (!allowedConnectors.includes(connector)) throw new Error("Invalid connector");
                sql += `${connector} `;
            }
        });
    }

    console.log("Executing Dynamic SQL:", sql);
    console.log("With Bind Variables:", binds);

    return await withOracleDB(async (connection) => {
        const result = await connection.execute(sql, binds);
        return result.rows;
    }).catch((err) => {
        console.error("Dynamic Selection Error:", err);
        throw err;
    });
}

function mapOracleError(err) {
    if (!err || !err.errorNum) {
        return err.message || "An unknown database error occurred.";
    }

    switch (err.errorNum) {
        case 1:
            return "Duplicate entry: This record already exists in the system.";
        case 1400:
            return "Missing information: Please ensure all required fields are filled out.";
        case 2290:
            return "Invalid input: The data provided does not meet system requirements.";
        case 2291:
            return "Missing reference: The related record (e.g., Volunteer, Location, or Donor) does not exist.";
        case 2292:
            return "Cannot delete: This item is currently being used elsewhere (e.g., linked to an active meal service).";
        case 904:
            return "System error: A query attempted to access an invalid column.";
        default:
            return `Database Error: ${err.message}`;
    }
}

async function executeDynamicProjection(tableName, requestedAttributes) {
    const allowedTables = {
        'Volunteer': ['VolunteerID', 'FullName', 'Phone', 'DateJoined'],
        'StaffMember': ['VolunteerID', 'Role', 'Salary'],
        'RoleAccess': ['Role', 'AccessLvl'],
        'Shift': ['ShiftID', 'ManagerID', 'StartDate'], 
        'Works': ['ShiftID', 'VolunteerID', 'StartDate']
    };

    if (!allowedTables[tableName]) {
        throw new Error(`Invalid table name provided: ${tableName}`);
    }

    const validAttributes = requestedAttributes.filter(attr => 
        allowedTables[tableName].includes(attr)
    );

    if (validAttributes.length === 0) {
        throw new Error("No valid attributes provided for projection.");
    }

    const selectClause = validAttributes.join(', ');
    const sql = `SELECT ${selectClause} FROM ${tableName}`;

    console.log("Executing Dynamic Projection SQL:", sql);

    return await withOracleDB(async (connection) => {
        const result = await connection.execute(sql, [], { 
            outFormat: oracledb.OUT_FORMAT_OBJECT 
        });
        return result.rows;
    }).catch((err) => {
        console.error("Dynamic Projection Error:", err);
        throw err;
    });
}

async function executeQuery(sql, binds = [], options = { autoCommit: true }) {
    return await withOracleDB(async (connection) => {
        try {
            const result = await connection.execute(sql, binds, options);

            return {
                success: true,
                data: result
            };
        } catch (err) {

            console.error(`[DB Error ${err.errorNum}]: ${err.message}`);

            return {
                success: false,
                message: mapOracleError(err)
            };
        }
    });
};

// Query 10: Division — volunteers who have worked every shift type
async function fetchVolunteersAllShiftTypes() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT v.VolunteerID, v.FullName
            FROM Volunteer v
            WHERE NOT EXISTS (
                SELECT DISTINCT s.ShiftType
                FROM Shift s
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM Works w
                    JOIN Shift s2 ON w.ShiftID = s2.ShiftID AND w.StartDate = s2.StartDate
                    WHERE w.VolunteerID = v.VolunteerID
                      AND s2.ShiftType = s.ShiftType
                )
            )
            ORDER BY v.FullName
        `);
        return result.rows;
    });
}

// Query 9: Nested Aggregation with GROUP BY - roles whose avg salary exceeds the overall avg salary
async function fetchRolesAboveAvgSalary() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT s.Role,
                   COUNT(*) AS StaffCount,
                   ROUND(AVG(s.Salary), 2) AS AvgSalary
            FROM StaffMember s
            GROUP BY s.Role
            HAVING AVG(s.Salary) > (
                SELECT AVG(Salary)
                FROM StaffMember
            )
            ORDER BY AVG(s.Salary) DESC
        `);
        return result.rows;
    }).catch(() => []);
}


module.exports = {
    testOracleConnection,
    fetchDemotableFromDb,
    initiateDemotable,
    insertDemotable,
    updateNameDemotable,
    countDemotable,
    fetchVolunteers,
    fetchShiftTypes,
    insertVolunteer,
    updateVolunteer,
    deleteVolunteer,
    fetchVolunteerRelated,
    fetchStaffRelated,
    fetchStaffMembers,
    fetchRoles,
    insertStaffMember,
    updateStaffMember,
    deleteStaffMember,
    fetchSalaryByRole,
    fetchRolesWithMinStaff,
    executeDynamicSelection,
    executeDynamicProjection,
    fetchVolunteersByShiftType,
    fetchRolesAboveAvgSalary,
    fetchVolunteersAllShiftTypes,
};