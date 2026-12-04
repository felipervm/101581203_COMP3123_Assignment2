const express = require("express");
const { query } = require("express-validator");
const authenticate = require("../middleware/auth");
const validate = require("../middleware/validate");
const { uploadPhoto, removeTemp } = require("../middleware/upload");
const { employeeBodyValidators, employeeIdParamValidator, employeeIdQueryValidator } = require("../validators/employeeValidators");
const { getEmployees, searchEmployees, createEmployee, getEmployeeById, updateEmployee, deleteEmployee } = require("../controllers/employeeController");

const router = express.Router();
router.use(authenticate);

const validateUploaded = (req, res, next) => {
  const { validationResult } = require("express-validator");
  if (!validationResult(req).isEmpty()) removeTemp(req);
  validate(req, res, next);
};

const searchValidators = ["department", "position"].map(field =>
  query(field).optional().isString().withMessage(field + " must be text")
    .isLength({ max: 100 }).withMessage(field + " must be at most 100 characters")
);

router.get("/employees/search", searchValidators, validate, searchEmployees);
router.get("/employees", getEmployees);
router.post("/employees", uploadPhoto, employeeBodyValidators, validateUploaded, createEmployee);
router.delete("/employees", employeeIdQueryValidator, validate, deleteEmployee);
router.get("/employees/:eid", employeeIdParamValidator, validate, getEmployeeById);
router.put("/employees/:eid", employeeIdParamValidator, validate, uploadPhoto, employeeBodyValidators, validateUploaded, updateEmployee);
module.exports = router;
