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
        const result = await connection.execute(
            `INSERT INTO Volunteer (VolunteerID, FullName, Phone, DateJoined) 
             VALUES (:volunteerID, :fullName, :phone, TO_DATE(:dateJoined, 'YYYY-MM-DD'))`,
            [volunteerID, fullName, phone, dateJoined],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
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

async function deleteVolunteer(volunteerID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `DELETE FROM Volunteer WHERE VolunteerID=:volunteerID`,
            [volunteerID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function fetchVolunteerRelated(volunteerID) {
    return await withOracleDB(async (connection) => {
        const staffResult = await connection.execute(
            `SELECT VolunteerID, Role, Salary FROM StaffMember WHERE VolunteerID = :volunteerID`,
            [volunteerID]
        );
        const worksResult = await connection.execute(
            `SELECT ShiftID, StartDate FROM Works WHERE VolunteerID = :volunteerID`,
            [volunteerID]
        );
        return {
            staffMember: staffResult.rows.length > 0 ? staffResult.rows[0] : null,
            works: worksResult.rows,
        };
    }).catch(() => ({ staffMember: null, works: [] }));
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

async function deleteStaffMember(volunteerID) {
    return await withOracleDB(async (connection) => {
        const shiftCheck = await connection.execute(
            `SELECT COUNT(*) FROM Shift WHERE ManagerID = :volunteerID`, [volunteerID]
        );
        const count = shiftCheck.rows[0][0];
        if (count > 0) {
            throw new Error(`Cannot delete: this staff member manages ${count} shift(s). Reassign or delete those shifts first.`);
        }
        const result = await connection.execute(
            `DELETE FROM StaffMember WHERE VolunteerID=:volunteerID`,
            [volunteerID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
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
    fetchStaffMembers,
    fetchRoles,
    insertStaffMember,
    updateStaffMember,
    deleteStaffMember,
    fetchSalaryByRole,
    fetchRolesWithMinStaff,
    fetchVolunteersByShiftType,
    fetchRolesAboveAvgSalary,
    fetchVolunteersAllShiftTypes,
};