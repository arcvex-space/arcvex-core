import mongoose from 'mongoose'

const UserSchema = new mongoose.Schema(
  {
    name:         { type: String, required: true, trim: true },
    email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    avatar:       { type: String, default: null },
    isActive:            { type: Boolean, default: true },
    roles:               [{ type: mongoose.Schema.Types.ObjectId, ref: 'Role' }],
    grantedPermissions:  { type: [String], default: [] },
    lastLoginAt:  { type: Date, default: null },
    resetToken:         { type: String, default: null, select: false },
    resetTokenExpiresAt: { type: Date, default: null, select: false },
    inviteToken:         { type: String, default: null, select: false },
    inviteTokenExpiresAt: { type: Date, default: null, select: false },
    invitedBy:           { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
)

UserSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.passwordHash
    delete ret.resetToken
    delete ret.resetTokenExpiresAt
    delete ret.inviteToken
    delete ret.inviteTokenExpiresAt
    delete ret.__v
    return ret
  },
})

export default mongoose.models.User || mongoose.model('User', UserSchema)
