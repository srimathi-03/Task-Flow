import mongoose from 'mongoose'

const activitySchema = new mongoose.Schema({
  action: { type: String, required: true },
  details: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
}, { _id: false })

const taskSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  status: { type: String, enum: ['pending', 'in-progress', 'completed'], default: 'pending' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  dueDate: { type: Date, default: null },
  category: { type: String, trim: true, maxlength: 40, default: 'General' },
  tags: { type: [{ type: String, trim: true, maxlength: 24 }], default: [] },
  activity: { type: [activitySchema], default: [] },
  completedAt: { type: Date, default: null },
}, { timestamps: true })

taskSchema.index({ user: 1, dueDate: 1 })
taskSchema.index({ user: 1, status: 1, createdAt: -1 })

export default mongoose.model('Task', taskSchema)
