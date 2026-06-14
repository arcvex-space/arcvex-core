import mongoose from 'mongoose'

const ModuleSchema = new mongoose.Schema({
  id:          { type: String, required: true, unique: true },
  name:        { type: String, required: true },
  version:     { type: String, required: true },
  author:      { type: String, required: true },
  description: { type: String, default: '' },
  icon:        { type: String, default: null },
  category:    { type: String, default: 'outros' },
  enabled:     { type: Boolean, default: true },
  installedAt: { type: Date, default: Date.now },
  config:      { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  dependencies: [String],
  permissions:  [String],
})

ModuleSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v
    return ret
  },
})

export default mongoose.models.Module || mongoose.model('Module', ModuleSchema)
