import mongoose from 'mongoose'

const ModuleLogSchema = new mongoose.Schema(
  {
    moduleId:    { type: String, required: true },
    action:      {
      type: String,
      enum: ['install', 'uninstall', 'enable', 'disable', 'update', 'config_change'],
      required: true,
    },
    fromVersion: { type: String, default: null },
    toVersion:   { type: String, default: null },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    meta:        { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  },
  { timestamps: true }
)

ModuleLogSchema.index({ moduleId: 1, createdAt: -1 })
ModuleLogSchema.index({ performedBy: 1 })

ModuleLogSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v
    return ret
  },
})

export default mongoose.models.ModuleLog || mongoose.model('ModuleLog', ModuleLogSchema)
