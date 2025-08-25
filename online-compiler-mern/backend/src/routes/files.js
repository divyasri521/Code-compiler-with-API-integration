const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const SavedFile = require('../../models/SavedFile.js');

const router = express.Router();

// Fallback file storage when MongoDB is not connected
const FALLBACK_DIR = path.join(__dirname, '../../../data');
const FALLBACK_FILE = path.join(FALLBACK_DIR, 'saved-files.json');

function isDbConnected() {
  return mongoose.connection && mongoose.connection.readyState === 1;
}

function ensureFallbackFile() {
  try {
    if (!fs.existsSync(FALLBACK_DIR)) {
      fs.mkdirSync(FALLBACK_DIR, { recursive: true });
    }
    if (!fs.existsSync(FALLBACK_FILE)) {
      fs.writeFileSync(FALLBACK_FILE, JSON.stringify([]), 'utf-8');
    }
  } catch (e) {
    console.error('Fallback storage init error:', e.message);
  }
}

function readFallbackFiles() {
  ensureFallbackFile();
  try {
    const raw = fs.readFileSync(FALLBACK_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('Fallback read error:', e.message);
    return [];
  }
}

function writeFallbackFiles(files) {
  ensureFallbackFile();
  try {
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(files, null, 2), 'utf-8');
  } catch (e) {
    console.error('Fallback write error:', e.message);
  }
}

// Get all saved files for a user
router.get('/', async (req, res) => {
  try {
    const { user = 'guest', language } = req.query;
    if (!isDbConnected()) {
      const all = readFallbackFiles();
      const filtered = all
        .filter(f => f.user === user && (!language || f.language === language))
        .map(({ code, input, ...meta }) => meta)
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      return res.json({ success: true, files: filtered });
    }

    let query = { user };
    if (language) query.language = language;
    const files = await SavedFile.find(query)
      .sort({ updatedAt: -1 })
      .select('filename language description tags createdAt updatedAt');
    res.json({ success: true, files });
  } catch (error) {
    console.error('Error fetching files:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch files' });
  }
});

// Get a specific file by ID
router.get('/:id', async (req, res) => {
  try {
    if (!isDbConnected()) {
      const all = readFallbackFiles();
      const file = all.find(f => f._id === req.params.id);
      if (!file) return res.status(404).json({ success: false, error: 'File not found' });
      return res.json({ success: true, file });
    }
    const file = await SavedFile.findById(req.params.id);
    if (!file) return res.status(404).json({ success: false, error: 'File not found' });
    res.json({ success: true, file });
  } catch (error) {
    console.error('Error fetching file:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch file' });
  }
});

// Save a new file
router.post('/', async (req, res) => {
  try {
    const { filename, code, language, input = '', description = '', tags = [], isPublic = false } = req.body;
    const user = req.body.user || 'guest';
    if (!filename || !code || !language) {
      return res.status(400).json({ success: false, error: 'Filename, code, and language are required' });
    }

    if (!isDbConnected()) {
      const all = readFallbackFiles();
      if (all.some(f => f.user === user && f.filename === filename)) {
        return res.status(400).json({ success: false, error: 'A file with this name already exists' });
      }
      const now = new Date().toISOString();
      const newFile = {
        _id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
        user, filename, code, language, input, description, tags, isPublic,
        createdAt: now, updatedAt: now
      };
      all.push(newFile);
      writeFallbackFiles(all);
      return res.status(201).json({ success: true, file: newFile });
    }

    // DB path
    const existingFile = await SavedFile.findOne({ user, filename });
    if (existingFile) {
      return res.status(400).json({ success: false, error: 'A file with this name already exists' });
    }
    const savedFile = new SavedFile({ user, filename, code, language, input, description, tags, isPublic });
    await savedFile.save();
    res.status(201).json({ success: true, file: savedFile });
  } catch (error) {
    console.error('Error saving file:', error);
    res.status(500).json({ success: false, error: 'Failed to save file' });
  }
});

// Update an existing file
router.put('/:id', async (req, res) => {
  try {
    const { filename, code, language, input, description, tags, isPublic } = req.body;
    const user = req.body.user || 'guest';
    if (!isDbConnected()) {
      const all = readFallbackFiles();
      const idx = all.findIndex(f => f._id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'File not found' });
      const file = all[idx];
      if (file.user !== user) return res.status(403).json({ success: false, error: 'Access denied' });
      if (filename && filename !== file.filename && all.some(f => f.user === user && f.filename === filename)) {
        return res.status(400).json({ success: false, error: 'A file with this name already exists' });
      }
      const updated = { ...file };
      if (filename) updated.filename = filename;
      if (code) updated.code = code;
      if (language) updated.language = language;
      if (input !== undefined) updated.input = input;
      if (description !== undefined) updated.description = description;
      if (tags !== undefined) updated.tags = tags;
      if (isPublic !== undefined) updated.isPublic = isPublic;
      updated.updatedAt = new Date().toISOString();
      all[idx] = updated;
      writeFallbackFiles(all);
      return res.json({ success: true, file: updated });
    }

    const file = await SavedFile.findById(req.params.id);
    if (!file) return res.status(404).json({ success: false, error: 'File not found' });
    if (file.user !== user) return res.status(403).json({ success: false, error: 'Access denied' });
    if (filename && filename !== file.filename) {
      const existingFile = await SavedFile.findOne({ user, filename });
      if (existingFile) return res.status(400).json({ success: false, error: 'A file with this name already exists' });
    }
    const updateData = {};
    if (filename) updateData.filename = filename;
    if (code) updateData.code = code;
    if (language) updateData.language = language;
    if (input !== undefined) updateData.input = input;
    if (description !== undefined) updateData.description = description;
    if (tags !== undefined) updateData.tags = tags;
    if (isPublic !== undefined) updateData.isPublic = isPublic;
    updateData.updatedAt = new Date();
    const updatedFile = await SavedFile.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json({ success: true, file: updatedFile });
  } catch (error) {
    console.error('Error updating file:', error);
    res.status(500).json({ success: false, error: 'Failed to update file' });
  }
});

// Delete a file
router.delete('/:id', async (req, res) => {
  try {
    const user = req.body.user || 'guest';
    if (!isDbConnected()) {
      const all = readFallbackFiles();
      const idx = all.findIndex(f => f._id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'File not found' });
      if (all[idx].user !== user) return res.status(403).json({ success: false, error: 'Access denied' });
      all.splice(idx, 1);
      writeFallbackFiles(all);
      return res.json({ success: true, message: 'File deleted successfully' });
    }
    const file = await SavedFile.findById(req.params.id);
    if (!file) return res.status(404).json({ success: false, error: 'File not found' });
    if (file.user !== user) return res.status(403).json({ success: false, error: 'Access denied' });
    await SavedFile.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'File deleted successfully' });
  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(500).json({ success: false, error: 'Failed to delete file' });
  }
});

// Search files
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;
    const { user = 'guest' } = req.query;
    if (!isDbConnected()) {
      const all = readFallbackFiles();
      const regex = new RegExp(query, 'i');
      const files = all
        .filter(f => f.user === user && (regex.test(f.filename) || regex.test(f.description) || (Array.isArray(f.tags) && f.tags.some(t => regex.test(t)))))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      return res.json({ success: true, files });
    }
    const files = await SavedFile.find({
      user,
      $or: [
        { filename: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { tags: { $in: [new RegExp(query, 'i')] } }
      ]
    }).sort({ updatedAt: -1 });
    res.json({ success: true, files });
  } catch (error) {
    console.error('Error searching files:', error);
    res.status(500).json({ success: false, error: 'Failed to search files' });
  }
});

module.exports = router;
