const mongoose = require('mongoose');

const savedFileSchema = new mongoose.Schema({
  user: { type: String, default: 'guest' },
  filename: { type: String, required: true },
  code: { type: String, required: true },
  language: { type: String, required: true },
  input: { type: String, default: '' },
  description: { type: String, default: '' },
  isPublic: { type: Boolean, default: false },
  tags: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field before saving
savedFileSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('SavedFile', savedFileSchema);
