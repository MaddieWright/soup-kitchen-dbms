// defines backend API routes, receives HTTP requests from the frontend and calls functions in appService.js 

const express = require('express');
const appService = require('./appService');

const router = express.Router();

// ----------------------------------------------------------
// API endpoints
// Modify or extend these routes based on your project's needs.
router.get('/check-db-connection', async (req, res) => {
    const isConnect = await appService.testOracleConnection();
    if (isConnect) {
        res.json({ success: true, message: 'connected' });
    } else {
        res.status(500).json({ success: false, message: 'unable to connect' });
    }
});

router.get('/demotable', async (req, res) => {
    const tableContent = await appService.fetchDemotableFromDb();
    res.json({ data: tableContent });
});

router.post("/initiate-demotable", async (req, res) => {
    console.log(`[ACTION] initiate-demotable`);
    const initiateResult = await appService.initiateDemotable();
    if (initiateResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.post("/insert-demotable", async (req, res) => {
    const { id, name } = req.body;
    console.log(`[ACTION] insert-demotable id=${id} name=${name}`);
    const insertResult = await appService.insertDemotable(id, name);
    if (insertResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.post("/update-name-demotable", async (req, res) => {
    const { oldName, newName } = req.body;
    console.log(`[ACTION] update-name-demotable oldName=${oldName} newName=${newName}`);
    const updateResult = await appService.updateNameDemotable(oldName, newName);
    if (updateResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.get('/count-demotable', async (req, res) => {
    const tableCount = await appService.countDemotable();
    if (tableCount >= 0) {
        res.json({
            success: true,
            count: tableCount
        });
    } else {
        res.status(500).json({
            success: false,
            count: tableCount
        });
    }
});

// simple endpoint to test grabbing all values from volunteers
router.get('/volunteers', async (req, res) => {
    try {
        const volunteers = await appService.fetchVolunteers();
        res.json({ success: true, data: volunteers });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/volunteers', async (req, res) => {
    const { volunteerID, fullName, phone, dateJoined } = req.body;
    console.log(`[ACTION] insert volunteer id=${volunteerID} name=${fullName}`);

    try {
        const result = await appService.insertVolunteer(volunteerID, fullName, phone, dateJoined);

        if (result) {
            return res.json({ success: true });
        }

        return res.status(400).json({
            success: false,
            message: 'Insert failed.'
        });
    } catch (err) {
        console.error(err);

        return res.status(400).json({
            success: false,
            message: err.message || 'Insert failed.'
        });
    }
});

router.put('/volunteers/:id', async (req, res) => {
    const { fullName, phone } = req.body;
    console.log(`[ACTION] update volunteer id=${req.params.id} name=${fullName}`);
    const result = await appService.updateVolunteer(req.params.id, fullName, phone);
    result ? res.json({ success: true }) : res.status(500).json({ success: false });
});

router.delete('/volunteers/:id', async (req, res) => {
    console.log(`[ACTION] delete volunteer id=${req.params.id}`);
    try {
        const { newManagerID } = req.body;
        const result = await appService.deleteVolunteer(req.params.id, newManagerID);

        if (result.success) {
            res.json({ success: true });
        } else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
});

router.get('/volunteers/:id/related', async (req, res) => {
    const related = await appService.fetchVolunteerRelated(req.params.id);
    res.json(related);
});

router.get('/staff', async (req, res) => {
    const staff = await appService.fetchStaffMembers();
    res.json({ success: true, data: staff });
});

router.get('/roles', async (req, res) => {
    const roles = await appService.fetchRoles();
    res.json({ success: true, data: roles });
});

router.post('/staff', async (req, res) => {
    const { volunteerID, role, salary } = req.body;
    console.log(`[ACTION] insert staff volunteerID=${volunteerID} role=${role}`);
    try {
        await appService.insertStaffMember(volunteerID, role, salary);
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.put('/staff/:id', async (req, res) => {
    const { role, salary } = req.body;
    console.log(`[ACTION] update staff id=${req.params.id} role=${role}`);
    try {
        const result = await appService.updateStaffMember(req.params.id, role, salary);
        result ? res.json({ success: true }) : res.status(500).json({ success: false, message: 'No rows updated.' });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.delete('/staff/:id', async (req, res) => {
    console.log(`[ACTION] delete staff id=${req.params.id}`);
    try {
        const { newManagerID } = req.body;
        const result = await appService.deleteStaffMember(req.params.id, newManagerID);

        if (result.success) {
            res.json({ success: true });
        } else {
            res.status(400).json({ success: false, message: result.message });
        }
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.get('/staff/:id/related', async (req, res) => {
    try {
        const related = await appService.fetchStaffRelated(req.params.id);
        res.json(related);
    } catch (err) {
        console.error(err);
        res.status(500).json({
            managedShifts: [],
            message: err.message
        });
    }
});


router.get('/shift-types', async (_req, res) => {
    try {
        const types = await appService.fetchShiftTypes();
        res.json({ success: true, data: types });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Join: Volunteer + Works + Shift filtered by ShiftType
router.get('/join/volunteers-by-shift', async (req, res) => {
    const { shiftType } = req.query;
    if (!shiftType || !shiftType.trim()) {
        return res.status(400).json({ success: false, message: 'shiftType query parameter is required.' });
    }
    console.log(`[ACTION] join volunteers-by-shift shiftType=${shiftType}`);
    try {
        const rows = await appService.fetchVolunteersByShiftType(shiftType.trim());
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Query 7: GROUP BY - salary stats per role
router.get('/analytics/salary-by-role', async (req, res) => {
    try {
        const rows = await appService.fetchSalaryByRole();
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Query 8: HAVING - roles with at least minCount staff members
router.get('/analytics/roles-min-staff', async (req, res) => {
    const minCount = parseInt(req.query.minCount) || 1;
    try {
        const rows = await appService.fetchRolesWithMinStaff(minCount);
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Query 9: Nested Aggregation with GROUP BY - roles whose avg salary exceeds the overall avg
router.get('/analytics/nested-above-avg-salary', async (_req, res) => {
    try {
        const rows = await appService.fetchRolesAboveAvgSalary();
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Query 10: Division - volunteers who have worked every shift type
router.get('/analytics/division-all-shift-types', async (_req, res) => {
    try {
        const rows = await appService.fetchVolunteersAllShiftTypes();
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/selection', async (req, res) => {
    try {
        const rows = await appService.executeDynamicSelection(req.body.tableName, req.body.conditions);
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.post('/projection', async (req, res) => {
    try {
        const rows = await appService.executeDynamicProjection(req.body.tableName, req.body.attributes);
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

module.exports = router;

