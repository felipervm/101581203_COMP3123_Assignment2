const Employee = require("../models/Employee");
const logger = require("../utils/logger");
const { removeTemp, deletePicture } = require("../middleware/upload");

async function ownershipResult(employeeId, userId) {
  const employee = await Employee.findById(employeeId);
  if (!employee) return { status: 404, message: "Employee not found" };
  if (employee.user.toString() !== userId)
    return { status: 403, message: "You are not authorized to access this employee" };
  return { employee };
}

const mutableFields = ["first_name","last_name","email","position","salary","date_of_joining","department"];
const pickEmployeeFields = body => Object.fromEntries(mutableFields.filter(key => Object.prototype.hasOwnProperty.call(body,key)).map(key => [key,body[key]]));

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function getEmployees(req, res, next) {
  try {
    const employees = await Employee.find({ user: req.user.id }).sort({ created_at: -1 });
    res.status(200).json({ success: true, count: employees.length, employees });
  } catch (error) { next(error); }
}

async function searchEmployees(req, res, next) {
  try {
    const query = { user: req.user.id };
    for (const field of ["department", "position"]) {
      if (typeof req.query[field] === "string" && req.query[field].trim()) {
        query[field] = { $regex: escapeRegex(req.query[field].trim()), $options: "i" };
      }
    }
    const employees = await Employee.find(query).sort({ created_at: -1 });
    res.status(200).json({ success: true, count: employees.length, employees });
  } catch (error) { next(error); }
}

async function createEmployee(req, res, next) {
  try {
    const data = { ...pickEmployeeFields(req.body), user: req.user.id };
    if (req.file) data.profile_picture = "/uploads/" + req.file.filename;
    const employee = await Employee.create(data);
    logger.info("Employee created", { employeeId: employee._id.toString(), userId: req.user.id });
    res.status(201).json({ success: true, message: "Employee created successfully", employee });
  } catch (error) { removeTemp(req); next(error); }
}

async function getEmployeeById(req, res, next) {
  try {
    const result = await ownershipResult(req.params.eid, req.user.id);
    if (!result.employee) return res.status(result.status).json({ success: false, message: result.message });
    res.status(200).json({ success: true, employee: result.employee });
  } catch (error) { next(error); }
}

async function updateEmployee(req, res, next) {
  try {
    const result = await ownershipResult(req.params.eid, req.user.id);
    if (!result.employee) {
      removeTemp(req);
      return res.status(result.status).json({ success: false, message: result.message });
    }
    const previousPicture = result.employee.profile_picture;
    const changes = pickEmployeeFields(req.body);
    Object.assign(result.employee, changes);
    if (req.file) result.employee.profile_picture = "/uploads/" + req.file.filename;
    await result.employee.save();
    if (req.file) deletePicture(previousPicture);
    logger.info("Employee updated", { employeeId: result.employee._id.toString(), userId: req.user.id });
    res.status(200).json({ success: true, message: "Employee updated successfully", employee: result.employee });
  } catch (error) { removeTemp(req); next(error); }
}

async function deleteEmployee(req, res, next) {
  try {
    const result = await ownershipResult(req.query.eid, req.user.id);
    if (!result.employee) return res.status(result.status).json({ success: false, message: result.message });
    await result.employee.deleteOne();
    deletePicture(result.employee.profile_picture);
    logger.info("Employee deleted", { employeeId: req.query.eid, userId: req.user.id });
    res.status(204).send();
  } catch (error) { next(error); }
}

module.exports = { getEmployees, searchEmployees, createEmployee, getEmployeeById, updateEmployee, deleteEmployee };
