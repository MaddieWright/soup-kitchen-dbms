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
        } catch(err) {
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

module.exports = {
    testOracleConnection,
    fetchDemotableFromDb,
    initiateDemotable,
    insertDemotable,
    updateNameDemotable,
    countDemotable,
    fetchVolunteers,
    insertVolunteer,
    updateVolunteer,
    deleteVolunteer,
    fetchVolunteerRelated,
};