import mongoose from 'mongoose'

const UserModuleSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  moduleId: { type: String, required: true },
  config:   { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
}, { timestamps: true })

UserModuleSchema.index({ userId: 1, moduleId: 1 }, { unique: true })

UserModuleSchema.set('toJSON', {
  transform(doc, ret) { delete ret.__v; return ret },
})

export default mongoose.models.UserModule || mongoose.model('UserModule', UserModuleSchema)
