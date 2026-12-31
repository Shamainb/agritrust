const router = require("express").Router();
const controller = require("../controllers/mosip.controller");

router.get("/login", controller.login);
router.get("/callback", controller.callback);

module.exports = router;
