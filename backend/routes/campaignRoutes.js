const express = require("express");
const router = express.Router();
const {
  createCampaign,
  getCampaigns,
  getCampaignById,
  verifyCampaign,
  updateProgress,
  deleteCampaign,
  updateCampaign,
} = require("../controllers/campaignController");
const { protect, admin, optionalProtect } = require("../middleware/auth");

router.route("/")
  .post(protect, createCampaign)
  .get(optionalProtect, getCampaigns);

router.route("/:id")
  .get(optionalProtect, getCampaignById)
  .put(protect, updateCampaign)
  .delete(protect, deleteCampaign);

router.put("/:id/verify", protect, admin, verifyCampaign);
// Manual progress update is admin-only. Normal donations go through PayHere.
router.put("/:id/progress", protect, admin, updateProgress);

module.exports = router;
