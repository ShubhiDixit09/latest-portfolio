// The stations that show their own screens. Each caption says only what the screen shows.
import { dharti as parcels } from './dharti';
import { facts, s } from './facts';
import { tour } from './tour';

export const dharti = () => tour('dharti', [30, 58, 138], [
  s('Continuity ribbon', 'dharti-strip', 'How much of the highway is one unbroken stretch, and the parcel that cuts it.'),
  s('GIS map', 'dharti-map', 'Cadastral parcels along the corridor, with a court stay marked on one.'),
  s('Money flow', 'dharti-money', 'Where the sanctioned money went, and the part stuck in escrow. Demo data.'),
  s('Award calculator', 'dharti-award', 'Compensation worked out under the RFCTLARR schedule.'),
  s('Family safeguard', 'dharti-sia', 'An award is blocked while any surveyed vulnerable family is left unmapped.'),
  s('Decision support', 'dharti-ask', 'Why a corridor is blocked, what would unlock it and what to do next.'),
  s('Proposal gateway', 'dharti-gateway', 'An agency files a land requisition for scrutiny.'),
  s('Process flowchart', 'dharti-flow', 'The whole acquisition, stage by stage and agency by agency.'),
  s('Audit timeline', 'dharti-audit', 'A parcel’s history, replayed, with hashed records.'),
  s('Officer roles', 'dharti-roles', 'Five officer views of the same corridor.'),
  s('Voice assistant', 'dharti-nicci', 'Ask for help in six Indian languages.'),
  s('Farmer desk', 'dharti-kisan', 'A landowner looks up a survey number and files a grievance.'),
  s('Citizen corner', 'dharti-citizen', 'Compensation status, grievances and help in one place.'),
  s('Legal drafting', 'dharti-nyaya', 'NyayaBot drafts an objection petition for a parcel.'),
  s('MIS report', 'dharti-mis', 'A printable dossier of the corridor for officials.'),
  s('Data ingestion', 'dharti-ingest', 'Bring in GeoJSON, CSV or JSON records and connect sources.'),
  { label: 'Break the road ▸', caption: 'Untick a paper and watch the buildable road stop there.', demo: true },
], parcels());

export const muskmelon = () => tour('muskmelon', [30, 58, 138], [
  s('Now Mode', 'muskmelon-now', 'Ask the twin, by typing or by voice.'),
  s('Time Lens', 'muskmelon-lens', 'Answer as of a date in the past.'),
  s('Belief Diff', 'muskmelon-diff', 'Compare a position at two points in time.'),
  s('Answer Receipt', 'muskmelon-receipt', 'Each answer shows how grounded it is. The figure is an estimate.'),
  facts('Honest answers', 'It says when it does not know.', [
    ['Honest absence', 'Tells apart “he never addressed this” from “the dataset does not have it”.'],
    ['Trap questions', 'Corrects a false premise instead of playing along.'],
    ['Labelled answers', 'Documented, synthesised from evidence, or inferred from persona.'],
  ]),
  facts('Memory', 'Two memories, kept apart.', [
    ['Context Capsule', 'Reuses the evidence already fetched for a follow-up question.'],
    ['User Twin', 'With permission, remembers the depth and tone you prefer.'],
    ['Your control', 'The profile can be inspected, edited, switched off or deleted.'],
  ]),
  s('Settings', 'muskmelon-settings', 'Voice, session counts and clearing past conversations.'),
  s('Sign in', 'muskmelon-enter', 'The door to a version-controlled knowledge twin of Elon Musk.'),
]);

export const ghartak = () => tour('ghartak', [30, 58, 138], [
  s('Night scores', 'ghartak-routes', 'Rajiv Chowk to Karol Bagh: each way home gets a score for that hour.'),
  s('One route', 'ghartak-route', 'Places open and the longest empty stretch on the chosen route.'),
  s('Along the way', 'ghartak-along', 'Street lights, rush, cameras and open shops along it.'),
  s('Best time', 'ghartak-time', 'The score again for each half hour you might leave.'),
  s('Help nearby', 'ghartak-help', 'Police and medical help, and where each sits on the trip.'),
  s('SOS', 'ghartak-sos', 'One screen with the helplines and a message to your contacts.'),
  s('Trip check-ins', 'ghartak-trip', 'It asks if you are OK when something looks off, and tells your people when you arrive.'),
  s('Walk + metro', 'ghartak-metro', 'The metro option, with the walks at both ends scored.'),
  s('Teen mode', 'ghartak-teen', 'Stricter ranking: open, busy roads first.'),
  s('Who is riding', 'ghartak-who', 'Me, a teen, a parent or an elder, each with its own defaults.'),
  s('Map layers', 'ghartak-layers', 'Choose what the map shows.'),
]);
