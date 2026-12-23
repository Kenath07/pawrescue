const express = require("express");
const {
  register,
  login,
  checkUsername,
  getMe,
  getUsers,
  toggleFavorite,
  getFavorites,
} = require("../controllers/authController");
const { protect, admin } = require("../middleware/auth");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/check-username", checkUsername);
router.get("/me", protect, getMe);
router.get("/users", protect, admin, getUsers);
router.post("/favorites/toggle", protect, toggleFavorite);
router.get("/favorites", protect, getFavorites);

module.exports = router;
