require('dotenv').config();
const mongoose = require('mongoose');

async function run() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/hackflow';
  console.log('Connecting to:', uri);
  await mongoose.connect(uri);

  const db = mongoose.connection.db;

  // 1. Check organizations
  const orgCount = await db.collection('organizations').countDocuments();
  console.log('Total Organizations:', orgCount);
  const sampleOrgs = await db.collection('organizations').find({}).limit(5).toArray();
  console.log('Organizations:', JSON.stringify(sampleOrgs.map(o => ({ id: o._id || o.id, name: o.name, userCount: o.userCount, verified: o.verified, type: o.type })), null, 2));

  // 2. Check private hackathons / access mode
  const hackathons = await db.collection('hackathons').find({}).toArray();
  console.log('\nHackathons list:');
  console.log(JSON.stringify(hackathons.map(h => ({
    id: h._id || h.id,
    title: h.title,
    accessMode: h.accessMode,
    eventInviteToken: h.eventInviteToken,
    institutionId: h.institutionId,
    institutionName: h.institutionName,
    status: h.status
  })), null, 2));

  // 3. Check EventInviteLink
  const invites = await db.collection('eventinvitelinks').find({}).toArray();
  console.log('\nEventInviteLinks list:');
  console.log(JSON.stringify(invites, null, 2));

  // 4. Check memberships
  const memberships = await db.collection('organizationmemberships').find({}).toArray();
  console.log('\nOrganizationMemberships list:');
  console.log(JSON.stringify(memberships.map(m => ({
    userId: m.userId,
    userName: m.userName,
    organizationName: m.organizationName,
    roleKey: m.roleKey,
    status: m.status
  })), null, 2));

  await mongoose.disconnect();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
