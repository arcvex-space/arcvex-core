import mongoose from 'mongoose'

const RoleSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    isSystem:    { type: Boolean, default: false },
    permissions: [{ type: String }],
  },
  { timestamps: true }
)

RoleSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v
    return ret
  },
})

export default mongoose.models.Role || mongoose.model('Role', RoleSchema)
