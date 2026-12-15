import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Agency from '../models/Agency.js';
import User from '../models/User.js';
import Candidate from '../models/Candidate.js';
import CandidateStageHistory from '../models/CandidateStageHistory.js';
import { ROLES } from '../config/constants.js';
import { generateAgencyCode, generateCandidateId } from '../utils/idGenerator.js';
import { normalizeEmail, normalizeMobile } from '../utils/helpers.js';

const IMPORT_BATCH = 'AGENCY_EXCEL_DEC_2026';

// 15 Recruitment Agencies / Sourcing Partners extracted from Column Q (Source)
const EXCEL_AGENCIES = [
  { name: 'Talent Corner', aliases: ['talent corner', 'talent corner// rebirth'], email: 'talentcorner@agency.alphaelevators.io', password: 'Alpha@TC2026', city: 'Chennai', phone: '9000001001' },
  { name: 'Work India', aliases: ['work india', 'workindia'], email: 'workindia@agency.alphaelevators.io', password: 'Alpha@WI2026', city: 'Chennai', phone: '9000001002' },
  { name: 'Renove8', aliases: ['renove8'], email: 'renove8@agency.alphaelevators.io', password: 'Alpha@RN2026', city: 'Chennai', phone: '9000001003' },
  { name: 'NuAltus', aliases: ['nualtus'], email: 'nualtus@agency.alphaelevators.io', password: 'Alpha@NA2026', city: 'Chennai', phone: '9000001004' },
  { name: 'CIC Services', aliases: ['cic services', 'cic'], email: 'cicservices@agency.alphaelevators.io', password: 'Alpha@CI2026', city: 'Chennai', phone: '9000001005' },
  { name: 'Lynchpin', aliases: ['lynchpin'], email: 'lynchpin@agency.alphaelevators.io', password: 'Alpha@LP2026', city: 'Bengaluru', phone: '9000001006' },
  { name: 'Rebirth', aliases: ['rebirth'], email: 'rebirth@agency.alphaelevators.io', password: 'Alpha@RB2026', city: 'Chennai', phone: '9000001007' },
  { name: 'Cliq HR', aliases: ['cliq hr'], email: 'cliqhr@agency.alphaelevators.io', password: 'Alpha@CH2026', city: 'Bengaluru', phone: '9000001008' },
  { name: 'Evabschool', aliases: ['evabschool'], email: 'evabschool@agency.alphaelevators.io', password: 'Alpha@EV2026', city: 'Chennai', phone: '9000001009' },
  { name: 'Matid', aliases: ['matid'], email: 'matid@agency.alphaelevators.io', password: 'Alpha@MT2026', city: 'Chennai', phone: '9000001010' },
  { name: 'Hire Sure', aliases: ['hire sure', 'hiresure'], email: 'hiresure@agency.alphaelevators.io', password: 'Alpha@HS2026', city: 'Chennai', phone: '9000001011' },
  { name: 'Vrushank', aliases: ['vrushank'], email: 'vrushank@agency.alphaelevators.io', password: 'Alpha@VR2026', city: 'Chennai', phone: '9000001012' },
  { name: 'Talisman', aliases: ['talisman'], email: 'talisman@agency.alphaelevators.io', password: 'Alpha@TL2026', city: 'Bengaluru', phone: '9000001013' },
  { name: 'LM Professional', aliases: ['lm professional'], email: 'lmprofessional@agency.alphaelevators.io', password: 'Alpha@LM2026', city: 'Chennai', phone: '9000001014' },
  { name: 'Indeed', aliases: ['indeed'], email: 'indeed@agency.alphaelevators.io', password: 'Alpha@IN2026', city: 'Chennai', phone: '9000001015' },
];

// All 141 verified candidate rows from the attached Excel sheet (Sl No 1..141)
// Format: [slNo, name, number, position, status, feedback, from, location, qualification, lastCompany, exp, relExp, currentCtc, expectedCtc, noticePeriod, willingToRelocate, source, mailId]
const EXCEL_ROWS = [
  [1, 'Deva Sudhakar', '7010193293', 'Technician', 'Closed', 'Not Suitable', '', '', 'SSLC', 'Electrician', '1.25', '0', '', '', '', '', 'Work India', ''],
  [2, 'Padmanabhan', '9043141970', 'Technician', 'Closed', 'Not Suitable', '', '', '', '', '', '', '', '', '', '', 'Work India', ''],
  [3, 'Srinivasan', '8438190249', 'Technician', 'Closed', 'Not Suitable', '', '', '', '', '', '', '', '', '', '', 'Work India', ''],
  [4, 'Akash', '9345694395', 'Technician', 'Closed', 'Not Suitable', '', '', '', '', '', '', '', '', '', '', 'Work India', ''],
  [5, 'Chandru', '9789627637', 'Technician', 'Closed', 'Not Suitable', '', '', '', '', '', '', '', '', '', '', 'Work India', ''],
  [6, 'Deepak', '9692540443', 'Technician', 'Closed', 'Not Suitable', '', '', '', '', '', '', '', '', '', '', 'Work India', ''],
  [7, 'Juber', '6301270873', 'Technician', 'Closed', 'Rescind the offer', 'Andra', 'Bengaluru', 'DME', 'EN Elevator', '4', '4', '25000', '35000', '30 Days Negotiable', 'Yes', 'Rebirth', ''],
  [8, 'Ajith Kumar', '9787532873', 'Technician', 'In Progress', 'Whatsapp Interview_25th nov_3:00//Check status with Kishore', 'Namakkal', 'Chennai', 'BE (Mech)', 'GS Lifts', '2', '2', '35000', '38000', '2 Weeks', 'Yes', 'Talent Corner', 'ajithkumar14072002@gmail.com'],
  [9, 'DEEPAK KUMAR SAHU', '6370360335', 'Technician', 'Closed', 'Not interested in relocating// Rejected', 'Odisha', 'Bengaluru', 'DME', 'Schindler', '2', '2', '25000', '-', '2 Weeks', 'No', 'Talent Corner', 'deepaksilver8@gmail.com'],
  [10, 'MAHARAJA S.', '9500254318', 'Sr. Technician', 'Closed', 'Joined', '', '', '', 'EN Elevator', '10', '10', '43000', '', '', 'Yes', 'Talent Corner', '96maharaja@gmail.com'],
  [11, 'SHAKULHAMEED S', '9790434326', 'Technician', 'In Progress', '09 Dec joining', 'Tirunelveli', 'Chennai', 'ITI Mech', 'EEE Group LLC', '3', '3', '25000', '30000', 'Immediate', '', 'Talent Corner', 'shakulhameed200@gmail.com'],
  [12, 'Suresh', '9985566502', 'Sr. Technician', 'Closed', 'Rescind the offer', 'Hyderabad', 'Chennai', 'ITI Mech', 'Nibav Elevators', '7', '7', '34000', '', '1 month', 'Yes', 'Rebirth', 'sureshvaddera11@gmail.com'],
  [13, 'BHARATHIRAJA SHANMUGAM', '9659110936', 'Trainee', 'Closed', 'Not Suitable', '', 'Chennai', 'DEEE', 'Wintech Electricals', '13', '0', '', '', '', '', 'Work India', ''],
  [14, 'AJAY KUMAR M', '9360355933', 'Trainee', 'Closed', 'Not Suitable', 'Paramakudi', 'Chennai', 'BE - EIE', '', '0', '0', '', '', '', '', 'Work India', ''],
  [15, 'AHILANDESWARI S', '9894010442', 'HR', 'Closed', 'Position Closed', 'Chennai', 'Chennai', 'MBA', '11MillionDream Consultancy', '7', '7', '', '', '', '', 'Talent Corner', 'akilasd23@gmail.com'],
  [16, 'Mahalakshmi', '9790751028', 'HR', 'Closed', 'Position Closed', 'Chennai', 'Chennai', 'BSc', '', '', '', '', '', '', '', 'Rebirth', ''],
  [17, 'Sujitha M', '7358170449', 'HR', 'Closed', 'Budget Constrain//Position Closed', 'Chennai', 'Chennai', 'MBA', 'Genius Consultants', '1', '1', '16667', '250000', '', '', 'Talent Corner', 'sujitham312@gmail.com'],
  [18, 'KEERTHANA NAIR', '9074669068', 'HR', 'Closed', 'Budget Constrain//Position Closed', 'Perumbavoor', 'Chennai', '', '', '', '', '120000', '25000', '1 month', '', 'Talent Corner', 'keerthananair2002@gmail.com'],
  [19, 'Sai Prasad', '8838163084', 'Technician', 'Closed', 'Offer Rescinded// shortlister(25k) cofirm joining by 11th dec// joining dec14', '', 'Chennai', 'ITI', '', '', '', '35000', '', '', '', 'Talent Corner// Rebirth', ''],
  [20, 'SEYED ABDUL RAHMAN KHAN', '9791647813', 'QC', 'In Progress', 'Whatsapp Interview_25th nov_3:00//Check status with Kishore', 'Ramanathapuram', 'Chennai/ Bengaluru', 'DME', 'OTIS', '22', '22', '45000', '55000', 'Immediate', 'Yes', 'Talisman', 'abdulrahmansyed34@gmail.com'],
  [21, 'MUDASSIR SHARIEFF A', '7708744562', 'QC', 'In Progress', 'Offer Roll out/ 28th December', 'Bengaluru', 'Chennai/ Bengaluru', 'ITI', 'Fuji', '5', '5', '', '', 'Immediate', 'Yes', 'Talisman', 'mudassirsharieff8@gmail.com'],
  [22, 'VIGNESH I', '9384367955', 'Technician', 'In Progress', 'Offer Rolled out// Yet to join//rnr', 'Chennai', 'Chennai', 'B Tech AI & Data Science', 'KONE', '', '', '20000', 'CS', '15', 'Yes', 'Talent Corner', 'krishnavignesh52@gmail.com'],
  [23, 'Ankit Kumar', '9795374515', 'Technician', 'In Progress', 'Schedule for interview', 'UP', '', '', '', '', '', '', '', '', '', 'Work India', 'kumar239126@gmail.com'],
  [24, 'Mohamed Ali Ginna', '7358613342', 'Technician', 'In Progress', 'RNR//Schedule for interview', 'Chennai', 'Chennai', 'ITI', 'Grace elevator', '5', '5', '', '', '', '', 'Work India', ''],
  [25, 'Muthu vasagam', '7219260669', 'Technician', 'In Progress', 'Schedule for interview', 'Chennai', 'Chennai', 'ITI', '', '', '', '18000', 'CS', 'Resume NA', '', 'Work India', 'muthuvasagam8087@gmail.com'],
  [26, 'Sushmitha', '8122606934', 'HR', 'Closed', 'Rejected//Position Closed', 'Chennai', 'Chennai', 'MBA', 'Kings IAS Academy', '0.5', '0.5', '20000', '20000', 'Immediate', '', 'Rebirth', 'msushmithasakthi@gmail.com'],
  [27, 'Ganesh Babalo Varak', '9518595699', 'Technician', 'In Progress', 'RNR//Schedule for interview', '', '', '', '', '', '', '', '', '', '', 'Rebirth', 'ganeshvarak557@gmail.com'],
  [28, 'ONKER GHOSH', '8148125410', 'Project Manager', 'Closed', 'Rejected//(no hands on experience in installation)', 'Chennai', 'Chennai', 'MA/ PGDCA', 'KONE Project Manager', '5', '4', '', '', '', 'Yes', 'Talent Corner', 'Ghoshomkarghosh@gmail.com'],
  [29, 'R. MATHANRAJ', '7349035149', 'Project Manager', 'Closed', 'Rejected//Not suitable', 'Chennai', 'Bengaluru', 'DEEE', 'TK Elevator', '19', '29', '16.5', '19', 'Immediate', 'Yes', 'Talent Corner', 'mathanrajramamoorthy@gmail.com'],
  [30, 'R. LOGESWARI', '6380652696', 'CRM Customer Acquisition', 'In Progress', 'Scheduled Interview at 11 on 09th December// rnr', 'Chennai', 'Bengaluru', 'BBA', 'Muthoot', '3', '2', '', '', '', '', 'Rebirth', 'rajeshlogeswari1@gmail.com'],
  [31, 'Rajesh', '9597330292', 'Technician', 'In Progress', 'offer released//09 dec joining', '', '', '', '', '', '', '', '', '', '', 'Talent Corner', 'raraj3562@gmail.com'],
  [32, 'SAMUVEL PONRAJ/ Dharmaraj', '8667069647', 'Sr. Technician', 'In Progress', 'RNR//Schedule for interview', '', '', '', '', '', '', '', '', '', '', 'Talent Corner', 'dharmarajsamuvel@gmail.com'],
  [33, 'ANISH ABDUL RAHMAN', '8792340484', 'Sr. Technician', 'in Progress', 'Schedule Interview//couldnt connect call', '', '', '', '', '', '', '', '', '', '', 'Talent Corner', 'anishrahman003@gmail.com'],
  [34, 'JAGADISH J', '8886262546', 'Sr. Technician', 'in Progress', 'rnr//09 dec 4-5pm interview// Candidate not interested to travel', '', '', '', '', '', '', '', '', '', '', 'Talent Corner', 'jagadishj629@gmail.com'],
  [35, 'Pramod R Bhogate', '8169251830', 'Ops Manager', 'Closed', 'Rejected//Not suitable', 'Mumbai', 'Bengaluru', '', 'Indiabulls Enterprises', '20', '10', '15', '18', '45 days', 'Yes', 'Cliq HR', 'pramodbhogate@yahoo.co.in'],
  [36, 'Aniket Kanse', '9518759609', 'QA', 'Closed', 'IT Background//rejected', 'Mumbai', 'Bengaluru', 'BE', 'Lord Abbett', '5', '5', '', '', 'Immediate', 'Yes', 'Direct', 'aniketkanse009@gmail.com'],
  [37, 'Santhakumar', '7904877516', 'Sr. Technician', 'Closed', 'Joined', '', 'Chennai', '10th', '', '', '', '', '', '', '', 'Mukesh', 'Santhakumar777555@gmail.com'],
  [38, 'R. MATHANRAJ', '', 'OPS Manager', 'Closed', 'Rejected', 'Chennai', 'Chennai/ Bengaluru', 'DEEE', 'TK ELEVATOR INDIA PVT. LTD.', '10', '10', '', '', '', '', 'Renove8', ''],
  [39, 'H. Rashidhun Hafiel', '', 'OPS Manager', 'in Progress', 'Not attended interview', 'Chennai', 'Chennai/ Bengaluru', '', 'KONE Elevators Company', '19', '19', '', '', '', '', 'Renove8', ''],
  [40, 'R. DHEENADHAYALAN', '9360454857', 'Technician', 'in Progress', 'Schedule Interview//RNR', 'Chennai', 'Chennai/ Bengaluru', 'ITI', 'Mitsubishi Electric', '3', '3', '40', 'CS', '15 Days', '', 'CIC Services', 'dheenadheena16195@gmail.com'],
  [41, 'Asai', '9095436540', 'Technician', 'in Progress', 'Joining on January// 27 dec joining', 'Chennai', 'Chennai', '', 'LSPMK Dubai company', '8', '8', '58', 'CS', 'Immediate', '', 'CIC Services', 'asaiasathambi309@gmail.com'],
  [42, 'LENIN ARULDHAS', '9092325326', 'Technician', 'in Progress', 'hold//asking madurai location(not willing to travel due to family)', 'Madurai', 'Chennai', '', 'Otis', '14', '14', '32', '40', 'Immediate', '', 'CIC Services', 'eninaruldhas@gmail.com'],
  [43, 'SURYA.V.N', '9066773156', 'Technician', 'in Progress', 'Schedule Interview//call back later', 'Bengaluru', 'Bengaluru', 'DEEE', 'Tycon Elevators Pvt. Ltd.', '3', '3', '4.5', 'CS', '2 Weeks', '', 'Talent Corner', 'bharjarisurya098@gmail.com'],
  [44, 'Mohammed Ayan', '6364508249', 'Technician', 'in Progress', 'Schedule Interview//RNR', 'Bengaluru', '', 'Diploma', '', '5.6', '5.6', '5.7', 'CS', 'Immediate', '', 'Talent Corner', 'mohammedayan298@gmail.com'],
  [45, 'V. Murali', '7338934664', 'OPS Manager', 'in Progress', 'Schedule Interview//10 dec 4-4.30pm interview// fix another direct interview with abeal sir for operations need', 'Mumbai', 'Chennai/ Bengaluru', 'B.Tech Mechanical', 'Escon Elevators', '23', '23', '21.8', 'CS', '15 Days', '', 'Renove8', 'pnpmurali@gmail.com'],
  [46, 'S. Palanikumar', '8130984967', 'OPS Manager', 'shortlisted', '10 dec 3 - 4pm interview// shortlisted (keep on hold for bgl)', 'Chennai', 'Chennai', 'B.Tech Mechanical', 'Johnson Lifts', '26', '26', '32', 'CS', 'Immediate', '', 'Renove8', 'palanikumar2923@gmail.com'],
  [47, 'SHAILESH YADAV', '9328862263', 'Technician', 'In Progress', 'joining dec 18 (22k + room)// offer released', '', '', '', '', '', '', '', '', '', '', 'Talent Corner', 'myshaileshl@gmail.com'],
  [48, 'TAMILARASAN M', '7639209595', 'CRM', 'Closed', 'Not Suitable', '', '', '', '', '', '', '', '', '', '', 'Talent Corner', ''],
  [49, 'Nikhil N Sulakhe', '7795384248', 'CRM', 'In Progress', 'Schedule for Interview//rnr', '', '', '', '', '', '', '', '', '', '', 'Cliq HR', 'nikhilsulakhe1@gmail.com'],
  [50, 'Priyanka', '9943595771 / 8939555869', 'HR', 'Closed', 'Position Closed', '', '', 'BE', '', '', '', '', '', '', '', 'Rebirth', 'priyankab601@gmail.com'],
  [51, 'Mohamed Ibrahim', '9361868535', 'OPS Manager', 'In Progress', 'Shortlisted//BGV Positive', 'Mumbai', 'Chennai', '', 'Fujitech', '', '', '', '', '', '', 'LM Professional', 'ibrahimmathar@yahoo.co.in'],
  [52, 'Basanta Golum', '971045641', 'QC', 'In Progress', 'Joining on 26th Dec', '', '', '', '', '', '', '', '', '', '', 'Talent Corner', 'basantagolum@gmail.com'],
  [53, 'SOUNDARYA K', '6363990886', 'CRM', 'In Progress', 'Schedule Interview// not available for interview', 'Thiruvannamalai', 'Chennai', 'BE', 'Urban Group', '4', '0', '5', '6', 'Immediate', 'Yes', 'Renove8', ''],
  [54, 'Arunkumar M', '9360255728', 'CRM', 'In Progress', 'Schedule Interview', 'Chennai', 'Chennai', 'B.Com', 'Urban Group', '4.5', '0', '3', '5', '30 Days', 'Yes', 'Renove8', ''],
  [55, 'Murali K', '8790899256', 'BDM', 'In Progress', '14 dec interview scheduled 11.30am// rnr', 'Bengaluru', 'Bengaluru', 'MSc', 'Odyssey Home Elevators', '6', '0', '7.5', '9', '15 Days', 'Yes', 'Renove8', ''],
  [56, 'D. JASWANTH', '7729943087', 'Technician', 'Closed', 'candidate not interested/Joined nibav last month not looking for job now', 'Tirupathi', 'Chennai', 'ITI', '', '3', '3', '3.5', 'CS', '20 Days', '', 'Talent Corner', ''],
  [57, 'NAVEEN S', '9655657814', 'Technician', 'In Progress', 'Schedule Interview//RNR', '', 'Chennai', 'Diploma', '', '10', '10', '5', 'CS', '1 Month', '', 'Talent Corner', ''],
  [58, 'Praveen Kumar', '9902256610', 'Technician', 'In Progress', '03 Dec 12 - 1.00 pm interview', '', '', 'ITI', 'EN ELEVATOR', '11', '', '44', '50', '30 Days', '', 'Renove8', 'praveenkumarky88@gmail.com'],
  [59, 'Sudhagar. M', '7550193646', 'Senior Technician', 'In Progress', '08 dec 4-5 pm interview// budget constraints', '', '', 'ITI', '', '10', '', '51', '60', '60 Days', '', 'Renove8', 'adolfsudhagar@gmail.com'],
  [60, 'Rajesh.D', '7639464543', 'Technician', 'In Progress', '30. nov interviewed ( 07. Dec joining 25k+ room)', '', '', 'ITI', '', '12', '', '64', '70', '60 Days', '', 'Renove8', 'drajesh977@gmail.com'],
  [61, 'Manjunatha Madiwalar', '6362441537', 'Technician', 'Closed', 'not interested', '', '', 'ITI', '', '8', '', '4.5', 'CS', '30 Days', '', 'Renove8', 'manju7090653077@gmail.com'],
  [62, 'Vasudev Rao', '8095374759', 'Technician', 'In Progress', 'Schedule for Interview//no response', '', '', 'ITI', '', '10', '', '6', '8', 'Immediate', '', 'Renove8', 'mgrao.19661971@gmail.com'],
  [63, 'Vengala Roopesh', '8106916919', 'Technician', 'In Progress', '09 dec 4-5pm interview// 1 month notice preferred for andhra region', '', '', 'Diploma', 'Johnson Lifts', '3', '3', '3.6', '5', 'Immediate', '', 'Renove8', 'viratroopesh555@gmail.com'],
  [64, 'N. Sathyanarayanan', '9790858028', 'Ops Manager', 'Closed', 'Not suitable', '', '', '', '', '', '', '', '', '', '', 'Rebirth', ''],
  [65, 'santhiya b', '6381280388', 'Front office', 'Closed', 'Not suitable', '', 'Chennai', 'BBA', '', '', '', '', '', '', '', 'Work India', ''],
  [66, 'priyadharshini', '8122129335', 'Front office', 'In Progress', 'Schedule for Interview', '', '', '', '', '', '', '', '', '', '', 'Work India', ''],
  [67, 'iswarya', '9500251728', 'Front office', 'Closed', 'looking for madurai region', '', '', '', '', '', '', '', '', '', '', 'Work India', ''],
  [68, 'divya', '8879973983', 'Front office', 'In Progress', 'Schedule for Interview//rnr', '', '', 'BA English', '', '4', '', '21k', '23k', '2 days left', '', 'Work India', ''],
  [69, 'M. MOHAMMED SAIBUDEEN', '7867937063', 'Technician', 'In Progress', 'Schedule for Interview//rnr', 'Bengaluru', 'Chennai/ Bengaluru', 'Diploma', '', '7', '7', '5.3', 'CS', '', '', 'Talent Corner', 'saibudeen3@gmail.com'],
  [70, 'Muthupandi Vellaichamy', '8098262926', 'Service Engineer', 'In Progress', '09 dec ,11-12 pm interview// not reachable', '', '', 'Diploma', '', '12', '12', '5', 'CS', '2 months', '', 'Talent Corner', 'muthupandi534@gmail.com'],
  [71, 'SIVA M', '8870774305', 'Senior Technician', 'In Progress', 'Heavy Budget// HOLD', '', '', '', '', '', '', '', '', 'Immediate Joinee', '', 'Kirubakaran', ''],
  [72, 'Srilalitha', '8122944010', 'CRM', 'In Progress', 'Scheduled Interview at 11 on 09th December// Shortlisted', 'Chennai', 'Chennai', '', '', '6.5', '4.06', '5.5', '', '', '', 'Matid', 'srilallisri676@gmail.com'],
  [73, 'Raichel Buila', '9986432364', 'CRM', 'Closed', 'Scheduled Interview at 11 on 09th December//Not suitable', 'Chennai', 'Chennai', '', '', '4', '4.2', '4.5', '', '', '', 'Matid', 'raichbuils1709@gmail.com'],
  [74, 'Meena shankar', '9176168794', 'Front office', 'In Progress', 'Withheld', 'Chennai', 'Puzhal', 'BSc Computer', '', '2', '2', '', '', '', '', 'Sony', ''],
  [75, 'Abirami', '8939217783', 'HR intern', 'In Progress', 'Withheld', 'Chennai', 'Padi', '', '', '', '', '', '', '', '', 'Sony', ''],
  [76, 'S.NANDHA GOPAL', '8754061826', 'Junior Technician', 'jan 20 joining', 'Schedule Interview//no response//09 dec schedule interview// jan 20 joining 23k+room', 'Chennai', 'Padi', 'DEEE', '', '', '', '', '', '', '', 'Talent Corner', 'nandhag554@gmail.com'],
  [77, 'S. Mohammed Abrar Ahmed', '9884752778', 'Operation Manager', 'In Progress', 'interview scheduled 05 dec - need to check timing with adarsh sir', '', 'Chennai', 'DEEE', '', '', '', '', '', '', '', 'Hire Sure', 'ahmed.abraar@gmail.com'],
  [78, 'Saranya', '7305101210', 'CRM Customer Acquisition', 'Closed', 'Schedule Interview//no response//Sched 13th December// not suitable', 'Chennai', 'Chennai', 'MBA', '', '', '', '20', '24', '15 Days', '', 'Hire Sure', ''],
  [79, 'RAJTHILAK S', '9976333570', 'Technician', 'In Progress', 'call back 08 dec 10.30am//rnr//Candidate not interested to travel', 'Erode', 'Chennai', 'ITI', '', '', '', '25', '35', '10 Days', '', 'Hire Sure', 'thilakragalai@gmail.com'],
  [80, 'Varshini S', '940697078', 'HR', 'Closed', 'Position Closed', '', '', '', '', '', '', '', '', '', '', 'Talent Corner', ''],
  [81, 'Jabeena shanavas', '9176061551', 'Front office', 'In Progress', 'interviewed (need to confirm for CRM position)', '', '', '', '', '', '', '', '', '', '', '', ''],
  [82, 'SATHISH KUMAR', '9500610420', 'Ops Manager', 'In Progress', 'candidate need to confirm timing for interview// dec 15 interview scheduled', 'Bengaluru', 'Bengaluru', 'BE', 'Johnson Lifts', '10', '8', '75', 'CS', '30 Days', '', 'Lynchpin', 'sathishkumarstar7@gmail.com'],
  [83, 'DINESH RAVI', '9597095472', 'Ops Manager', 'In Progress', 'interview schedule// rnr', 'Bengaluru', 'Bengaluru', 'B Tech', 'EON ELEVATORES', '9', '9', '75', 'CS', '30 Days', '', 'Lynchpin', 'dinesh20raj@gmail.com'],
  [84, 'Asif M', '8105153894', 'CRM', 'In Progress', 'interested for bangalore region only', 'Bengaluru', 'Bengaluru', 'BSc', 'Otis Global', '5.5', '4', '41', 'CS', '60 Days', '', 'Lynchpin', 'asifamiri88@gmail.com'],
  [85, 'Jeba dharshini', '7397012204', 'CAD Designer (Electrical)', 'In Progress', 'looking for CAD designing (electrical part)//hold', '', '', '', '', '', '', '', '', '', '', 'Mari reference', ''],
  [86, 'mohammad sufiyan', '8682944890', 'Sr. Technician', 'In Progress', 'Dec 07 joining (25k + room)//rnr', '', '', '', '', '', '', '', '', '', '', '', ''],
  [87, 'Vairamutha', '9003877752', 'Technical trainee', 'Closed', 'Joined', '', '', '', '', '', '', '', '', '', '', 'M. vaikundaraja Reference', ''],
  [88, 'YALLAPPA PRADHANI', '9008505260', 'QC', 'In Progress', '', 'Bengaluru', 'Bengaluru', 'BEEE', 'TKE Elevator Pvt. Ltd.', '18', '18', '75', 'CS', '30 Days', '', 'Lynchpin', 'yallappapradhani@gmail.com'],
  [89, 'Elangopandi', '9344556073', 'Technician', 'Rejected', 'Offer Rolled out//Offered to join on 25th november(candidate not willing to travel)', 'Madurai', 'Chennai', '', 'Johnson Lift And Escalator', '5', '5', '3 L', '4 L', '15 Days', '', 'Talent Corner', 'pandie725@gmail.com'],
  [90, 'VISHNU RAJ', '7909127122', 'Technician', 'In Progress', 'rnr//In Progress', 'Kerala', 'Bengaluru', '', 'Travancore Medical College Hospital', '14', '9', '4.2', '5.7', '30 Days', '', 'Cliq HR', 'vishnurajleo@gmail.com'],
  [91, 'Santosh Kumar Dakua', '9556535132 / 9372108795', 'Senior Technician', 'In Progress', '07 dec interviewed//Dec 14 joining (45k package bgl region)// DEC16 JOINING', '', '', '', 'Hydraulic Home Lift Grand Prix', '15', '10', '47', '50', 'Immediate', '', 'Cliq HR', 'armandakua@gmail.com'],
  [92, 'Deepa', '9945066297', 'Sales', 'In Progress', 'Schedule for interview', '', '', '', '', '', '', '', '', '', '', 'Nithesh sir', ''],
  [93, 'VAJIHA FATHIMA MA', '9941975378', 'CRM', 'In Progress', 'interviewed on 09th December 11 AM// shortlisted', 'Chennai', 'Chennai', 'MBA', 'Nexus Innovative Solutions', '5', '5', '30', '40', 'Immediate', '', 'Hiresure', 'vajiha8254@gmail.com'],
  [94, 'ASHU PRIYA', '6202378865', 'CRM', 'Closed', 'Not Interested', 'Chennai', 'Chennai', 'BBA', 'Integrated Business Solution', '6', '6', '35', '40', 'Immediate', '', 'Vrushank', 'ashupriyacareers@gmail.com'],
  [95, 'ANSHU PRIYA', '8248933405', 'CRM', 'Closed', 'Not Interested', 'Chennai', 'Chennai', 'BBA', 'Integrated Business Solution', '6', '6', '35', '40', 'Immediate', '', 'Vrushank', 'anshupriyacareers@gamil.com'],
  [96, 'SHYAM BABU H', '8655908347', 'Ops Manager', 'hold', '10 dec 3.30pm - 4.00pm interview scheduled// Candidate looking for sales role(hold for bgl)', 'Bengaluru', 'Bengaluru', 'BE', 'OTIS Elevator Company', '10', '10', '58K', 'CS', '30 Days', '', 'Lynchpin', 'shyam2395@gmail.com'],
  [97, 'RISHABH SHUKLA', '9140066562', 'Technician', 'closed', 'Hold( Recommended)//package concern(need a final interview before hiring)', 'Lucknow', 'Bengaluru', '12th', '12Metro Elevators Pvt. Ltd.', '21', '21', '30', '40', 'Immediate', '', 'Lynchpin', 'lkorishabh@gmail.com'],
  [98, 'ARJUN D NAIR', '9176489858', 'Sales Manager/ BDM', 'In Progress', 'dec 14 4-5pm interview', 'Chennai', 'Chennai/ Bengaluru', 'B.Com', 'ASIAN LIFTS & ESCALATORS PVT LTD', '13', '3', '85K', '1 Lakh', '30 Days', '', 'Lynchpin', 'arjunnair13892@gmail.com'],
  [99, 'Varun N Kurup', '9562502375', 'Senior Technician', 'In Progress', 'rnr', 'Chennai', 'Chennai/ Bengaluru', 'Diploma in Elevator technology', 'Johnson lift pvt ltd', '15', '15', '33333', 'CS', '90 Days', '', 'CIC', 'varunnarayan13@gmail.com'],
  [100, 'ASHOKKUMAR', '6383958179', 'Senior Lift Technician', 'In Progress', 'rnr', 'Chennai', 'Chennai/ Bengaluru', 'DME', 'OTIS Elevator & Escalator Co.', '15', '15', '100000', 'CS', '30 Days', '', 'CIC', 'ashokkumardme91@gmail.com'],
  [101, 'Syed Ismail', '9489887603', 'Technician', 'In Progress', 'candidate not interested', 'Chennai', 'Chennai', 'DME', 'HONEYWELL AUTOMATION INDIA LIMITED', '8', '8', '45', 'CS', '60 Days', '', 'CIC', 'syedismailsr123@gmail.com'],
  [102, 'Jesu Raja', '9967421535', 'Technician', 'In Progress', 'rnr', 'Bengaluru', 'Bengaluru', 'ITI', 'Tk elevator pvt ltd', '15', '15', '53', '70', '90 Days', '', 'CIC', 'jesuraja.nadar88@gmail.com'],
  [103, 'Grifin Antony', '9539868536', 'Technician', 'In Progress', '11 dec interview 4-5 pm', 'Kerala', 'Chennai/ Bengaluru', 'Diploma in Elevator Technology', 'Metro Lifts', '11', '11', '38', 'CS', '30 Days', '', 'CIC', ''],
  [104, 'Ameer khan', '9342237293', 'Technician', 'In Progress', '11 dec interview 4-5 pm', 'Chennai', 'Chennai', 'BE Mechanical', 'Super Glaze Contracting and Trading', '8', '8', '40', 'CS', '30 Days', '', 'CIC', 'ameer.kh007@gmail.com'],
  [105, 'Sampad Samanta', '9239821465', 'Senior Technician', 'In Progress', '14 dec 11 - 12pm interview', 'Bengaluru', 'Bengaluru', 'DME', 'EN Elevator Installer Pvt Ltd', '4', '1', '23', '30', 'Immediate', '', 'Lynchpin', 'sampathsamant@gmail.com'],
  [106, 'Rajesh', '8939484881', 'Technician', 'Closed', 'Joining on 9th December// joined', 'Chennai', 'Chennai', 'SSLC', 'Sub Contract', '30', '30', '', '', '', '', 'Srinivasan', 'samuelrajesh436@gmail.com'],
  [107, 'Charles', '9840707974', 'Technician', 'Closed', 'Joining on 9th December// joined', 'Chennai', 'Chennai', 'SSLC', 'Sub Contract', '10', '10', '', '', '', '', 'Rajesh', 'joshuvacharles60@gmail.com'],
  [108, 'M. THINAKARAN', '9384443238', 'Sales', 'In Progress', 'Schedule Interview', 'Chennai', 'Chennai', 'MBA', 'Fresher', '0', '0', 'CS', 'CS', '', '', 'Evabschool', 'Karan600256@gmail.com'],
  [109, 'MAHALAKSHMI GUNASEELAN', '8838569613', 'Finance Assistant', 'In Progress', 'Schedule Interview', 'Chennai', 'Chennai', 'MBA', 'Fresher', '0', '0', 'CS', 'CS', '', '', 'Evabschool', 'mahalakshmiguna0412@gmail.com'],
  [110, 'S. MEGA', '8428785834', 'Finance Assistant', 'In Progress', 'Schedule Interview', 'Chennai', 'Chennai', 'MBA', 'Fresher', '0', '0', 'CS', 'CS', '', '', 'Evabschool', 'mmega7230@gmail.com'],
  [111, 'Aathira SP', '9150148471', 'Finance Assistant/MIS', 'In Progress', 'Schedule Interview', 'Chennai', 'Chennai', 'MBA', 'Fresher', '0', '0', 'CS', 'CS', '', '', 'Evabschool', 'aathuma2454@gmail.com'],
  [112, 'TAMILARASAN K', '7603959347', 'MIS/CRM Intern', 'In Progress', 'Schedule Interview', 'Chennai', 'Chennai', 'MBA', 'Fresher', '0', '0', 'CS', 'CS', '', '', 'Evabschool', 'tamilarasantamil1224@gmail.com'],
  [113, 'Harini', '7305385735', 'Front Office', 'In Progress', '10 dec 11.00 - 11.30 interview scheduled// rnr', 'Chennai', 'Chennai', 'B.Com', 'Fresher', '0', '0', '0', '0', 'Immediate', '', 'Work India', 'harini.velu11@gmail.com'],
  [114, 'BISMI BEGUM', '9361867700', 'Front Office', 'In Progress', '09 Dec (Shortlisted)', 'Chennai', 'Chennai', 'B.Com', 'IAS Academy', '2', '3', '20', '20', 'Immediate', '', 'WorkIndia', 'bismi0207@gmail.com'],
  [115, 'SANTHOSH SARATH CHAND', '9994798494', 'Ops Manager', 'Hold', 'Get feedback from Mr. Adarsh// Schedule G Meet//hold(no hands on exp in installation)', 'Bengaluru', 'Bengaluru', 'MBA', 'Otis', '10', '10', '11.5', 'CS', '30 Days', '', 'NuAltus', 'santhoshsarathchand@gmail.com'],
  [116, 'Vel Murugan', '7395974957', 'Ops Manager', 'Closed', 'Get feedback from Mr. Adarsh// Not suitable', 'Chennai', 'Chennai', 'Diploma in Automobile', 'Knight Frank India (P) Ltd.', '20', '15', '8', 'CS', '30 Days', '', 'NuAltus', 'velsauto@gmail.com'],
  [117, 'PRABHAKARAN', '9789231191', 'Technical Engineer', 'In Progress', '14 dec gmeet with adarsh', '', '', '', '', '9', '9', '9', 'CS', '60 Days', '', 'Talent Corner', 'prabhaece91@gmail.com'],
  [118, 'AHAMED UKASHA N', '7092300764', 'CRM', 'In Progress', 'Schedule for Interview', 'Chennai', 'Chennai', 'B.Tech Chemical', 'SAMEERA FOUNDATION PRIVATE LIMITED', '4', '4', '', '', '', '', 'Indeed', 'ahamedukasha0212@gmail.com'],
  [119, 'Lokesh', '7806811205', 'Technician', 'In Progress', 'rnr', 'Chennai', 'Chennai', 'ITI - Electrician', 'Mitsubishi', '20', '20', '5', 'CS', '30 Days', '', 'Talent Corner', 'cancanlokesh@gmail.com'],
  [120, 'Mohammad Arif Ahmad', '9390915844', 'Ops Manager', 'Rejected', '4.30 -5.00pm 11 dec interview// not relevant to lift industry', 'Chennai', 'Chennai', 'B Tech ECE', 'NK mobility', '22', '16', '15', '20', '15 Days', '', 'Cliq HR', 'mdarif_903@yahoo.com'],
  [121, 'Selva Ganapathy S', '9866172991', 'Ops Manager', 'In Progress', 'rnr// call back later', 'Chennai', 'Chennai', 'Diploma ECE', 'Otis Elevator Company India Ltd.', '20', '16', '16', '20', 'Immediate', '', 'Cliq HR', 'appsiva@gmail.com'],
  [122, 'Saranya J', '8681993190', 'CRM- Customer Acquisition', 'In Progress', 'Schedule for Interview', 'Chennai', 'Chennai', '', 'SMFG INDIA CREDIT', '12', '2', '5.5', '7.5', 'Immediate', '', 'NuAltus', 'divya.janardhanan89@gmail.com'],
  [123, 'Syed Mohammed Nawaz', '9363519566', 'CRM- Customer Acquisition', 'In Progress', 'Schedule for Interview', 'Chennai', 'Chennai', '', 'Access Healthcare', '5', '5', '6', 'CS', 'Immediate', '', 'NuAltus', 'synawaz1896official@gmail.com'],
  [124, 'Mahavishnu', '9080153557', 'Senior Technician', 'In Progress', '11 dec interview 4.30 -5 pm', 'Chennai', 'Chennai', '', 'OTIS Elevator India Pvt. Ltd.', '12', '12', '10.6', '13', '30 Days', '', 'NuAltus', 'Vishnumaha416@gmail.com'],
  [125, 'Mathivanan', '9786958054', 'Senior Tech Engineer', 'In Progress', '14 dec gmeet with adarsh', 'Chennai', 'Chennai', '', 'M/s. Johnson Lifts PVT LTD', '8', '8', '8', '10', '30 Days', '', 'NuAltus', 'mathinnp@gmail.com'],
  [126, 'Mohammad Ayan', '6364508249', 'Senior Technician', 'In Progress', '11 dec interview 4-5 pm', 'Chennai', 'Chennai', '', 'EN ELEVATORS', '6', '5', '6.64', '7.8', 'Immediate', '', 'NuAltus', 'mohammedayan298@gmail.com'],
  [127, 'Renuka Devi', '9080935235', 'CRM', 'In Progress', '12 dec interview scheduled 3-4 pm', 'Chennai', 'Chennai', '', '', '10', '10', '38K', '45K', '20 Days', '', 'Matid', 'renuka250696@gmail.com'],
  [128, 'K C SUNDARI', '8939651209', 'CRM', 'In Progress', '12 dec interview scheduled 3-4 pm', 'Chennai', 'Chennai', 'BA', 'National Polyplast Pvt. Ltd', '13', '6', '41', '45', '10 Days', '', 'Vrushank', 'Spmj1209@gmail.com'],
  [129, 'Pratheeba S', '6380990105', 'CRM', 'In Progress', 'rnr', 'Chennai', 'Chennai', 'BSc', 'KUN TATA MOTORS', '7', '7', '40', '50', 'Immediate', '', 'Vrushank', 'pratheebasam@gmail.com'],
  [130, 'Mohan G', '6380969807', 'Technician', 'Hold', 'interviewed 11 dec( budget constraints + sat and sun leave)', 'Chennai', 'Chennai', '', '', '', '', '', '', '', '', 'Felies(technician)', 'mohangovindaraj510@gmail.com'],
  [131, 'Dheenadhayalan', '9360454857', 'Technician', 'Hold', 'With held interview from Abeal', 'Chennai', 'Chennai', 'ITI', 'Real Tech', '5', '5', '4.8', '5.4', '15 Days', '', 'NuAltus', 'dheenadheena16195@gmail.com'],
  [132, 'Shivalinga', '7892785208', 'Senior Technician', 'In Progress', 'Schedule for Interview', 'Bengaluru', 'Bengaluru', 'ITI', 'Gopalan Enterprises', '10', '7', '6.6', '7.5', '30 Days', '', 'NuAltus', 'snakeshivappa4u@gmail.com'],
  [133, 'S.Veeramanikandan', '7401343935', 'Senior Technician', 'Hold', 'With held interview from Abeal', 'Chennai', 'Chennai', 'ITI', 'NIBAV & ELITE Lifts', '9', '7', '4.8', '5.7', '30 Days', '', 'NuAltus', 'veeramanikandan084@gmail.com'],
  [134, 'Rajesh', '7639464543', 'Senior Technician', 'In Progress', 'Schedule for Interview', 'Bengaluru', 'Bengaluru', 'Diploma', 'Fujitec India Pvt Ltd', '15', '12', '6.4', '8.4', '30 Days', '', 'NuAltus', 'drajesh977@gmail.com'],
  [135, 'Sayed Suleman Basha Chillur', '8792946678', 'BDM', 'Closed', "Show the profile to Adarsh// If the's OK then Schedule for Interview (From Nibav)//Rejected by Adarsh", 'Bengaluru', 'Bengaluru', 'MBA', 'NIBAV HOME LIFTS', '5', '5', '8.8', '13', '30 Days', '', 'Matid', 'meetmaxnaveed@gmail.com'],
  [136, 'AVINASH S', '7795569879', 'BDM', 'In Progress', 'rnr', 'Bengaluru', 'Bengaluru', 'B.Com', 'SNEHA ELEVATORS LLP', '7', '3', '', '', '', '', 'Talent Corner', 'Avinashsubramani1997@gmail.com'],
  [137, 'ABHAY KRISHNA', '8129186930', 'BDM', 'In Progress', 'rnr// candidate not available for interview call back later// dec 15 3-4 pm interview', 'Bengaluru', 'Bengaluru', 'MBA', 'Otis Elevator', '7', '6', '', '', '', '', 'Talent Corner', 'akthealist@gmail.com'],
  [138, 'Nithyasree', '9962884093', 'Front Office', 'In Progress', '16 dec interview scheduled', 'Chennai', 'Chennai', 'BA', '', '', '', '', '', '', '', 'WorkIndia', ''],
  [139, 'S N MANOJ', '8618305688', 'BDM', 'In Progress', '15 dec 2-3 pm interview scheduled', 'Bengaluru', 'Bengaluru', '', '', '', '', '', '', '', '', 'Lynchpin', 'leomanoj8212@gmail.com'],
  [140, 'Om Prakash', '9900448508', 'BDM', 'In Progress', '15 dec 2.30- 3.00pm', 'Bengaluru', 'Bengaluru', 'MBA', 'LALITHA VENTURES', '6.5', '6', '7.7', '8', 'Immediate', '', 'NuAltus', 'omprakashkerebandi@gmail.com'],
  [141, 'Sayed suleman Basha', '8792946678', 'BDM', 'In Progress', 'Schedule for Interview', 'Bengaluru', 'Bengaluru', 'MBA', 'Nibav Home Lifts', '6', '4', '8.8', '12', 'Immediate', '', 'NuAltus', 'meetmaxnaveed@gmail.com'],
];

function inferDepartment(position = '') {
  const p = position.toLowerCase();
  if (/\b(hr|human resource)\b/.test(p)) return 'Human Resources';
  if (/\b(qc|qa|quality)\b/.test(p)) return 'Quality & Safety';
  if (/\b(crm|mis|customer)\b/.test(p)) return 'CRM/ Customer Succession';
  if (/\b(bdm|sales)\b/.test(p)) return 'Sales & Business Development';
  if (/\b(finance|account)\b/.test(p)) return 'Finance & Accounts';
  if (/\b(front office|admin)\b/.test(p)) return 'Administration';
  return 'Engineering/ Operations';
}

function parseNum(val = '') {
  const s = String(val || '').trim();
  if (!s || /^[-cs]+$/i.test(s)) return 0;
  const match = s.match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

function parseSalary(val = '') {
  const s = String(val || '').trim();
  if (!s || /^(cs|-|0)$/i.test(s)) return 0;
  const num = parseNum(s);
  if (!num) return 0;
  if (/lakh|\bl\b/i.test(s)) return Math.round(num * 100000);
  if (/k\b/i.test(s)) return Math.round(num * 1000);
  if (num < 100) {
    // Small numbers in this sheet represent either LPA (e.g., 4.5, 16.5) or monthly K (e.g., 35, 75)
    if (String(s).includes('.') || num <= 25) return Math.round(num * 100000);
    return Math.round(num * 1000);
  }
  return Math.round(num);
}

function mapStageAndJoining(statusRaw = '', feedbackRaw = '') {
  const st = String(statusRaw || '').trim().toLowerCase();
  const fb = String(feedbackRaw || '').trim().toLowerCase();

  // 1. Joined
  if (/\bjoined\b/.test(fb) && !fb.includes('joined nibav')) {
    return { stage: 'Joined', joiningStatus: 'Joined', joiningDate: null };
  }

  // 2. Closed / Rejected / Not Interested
  if (st === 'closed' || st === 'rejected' || /\b(not suitable|rescind|rejected|position closed|not interested)\b/.test(fb)) {
    // Exception: row 97 has closed + "Hold( Recommended)" -> keep Rejected per status 'closed'
    return { stage: 'Rejected', joiningStatus: 'Pending', joiningDate: null };
  }

  // 3. Joining Pending / Offer Released
  if (
    st.includes('joining') ||
    /\b(joining|yet to join|offer released|offer rolled out)\b/.test(fb)
  ) {
    let joiningDate = null;
    if (/28th?\s*dec/i.test(fb)) joiningDate = new Date('2026-12-28');
    else if (/27\s*dec/i.test(fb)) joiningDate = new Date('2026-12-27');
    else if (/26th?\s*dec/i.test(fb)) joiningDate = new Date('2026-12-26');
    else if (/dec\s*18/i.test(fb)) joiningDate = new Date('2026-12-18');
    else if (/dec\s*16/i.test(fb)) joiningDate = new Date('2026-12-16');
    else if (/09\s*dec/i.test(fb)) joiningDate = new Date('2026-12-09');
    else if (/07\.?\s*dec|dec\s*07/i.test(fb)) joiningDate = new Date('2026-12-07');
    else if (/jan\s*20/i.test(fb) || /jan\s*20/i.test(st)) joiningDate = new Date('2027-01-20');

    return { stage: 'Joining Pending', joiningStatus: 'Confirmed', joiningDate };
  }

  // 4. Offer Roll Out
  if (/offer roll\s*out/i.test(fb)) {
    const joiningDate = /28th?\s*dec/i.test(fb) ? new Date('2026-12-28') : null;
    return { stage: 'Offer Letter Generated', joiningStatus: 'Pending', joiningDate };
  }

  // 5. Shortlisted
  if (st === 'shortlisted' || /\bshortlisted\b/.test(fb)) {
    return { stage: 'Shortlisted', joiningStatus: 'Pending', joiningDate: null };
  }

  // 6. Interview Scheduled / Interviewed (specific date/time/gmeet/whatsapp interview)
  if (
    /\b(whatsapp interview|gmeet|interviewed|scheduled interview|interview scheduled|not attended interview)\b/.test(fb) ||
    /\b(\d{1,2}\s*(dec|nov|jan)|dec\s*\d{1,2})\b.*\b(interview|pm|am|gmeet)\b/.test(fb) ||
    /\b\d{1,2}\s*dec\s*\d/.test(fb)
  ) {
    return { stage: 'Interview Scheduled', joiningStatus: 'Pending', joiningDate: null };
  }

  // 7. Default for In Progress / Hold -> Screening
  return { stage: 'Screening', joiningStatus: 'Pending', joiningDate: null };
}

function classifySource(sourceRaw = '', agencyByAlias) {
  const clean = String(sourceRaw || '').trim();
  const key = clean.toLowerCase();
  if (!clean || key === 'direct') {
    return { source: 'Direct Walk-in', agency: null, referredByName: '' };
  }
  const matchedAgency = agencyByAlias.get(key);
  if (matchedAgency) {
    return { source: 'Agency', agency: matchedAgency, referredByName: '' };
  }
  // Named employee/internal references
  const refName = clean.replace(/\s*reference$/i, '').trim();
  return { source: 'Employee Referral', agency: null, referredByName: refName };
}

async function runImport() {
  await connectDB();

  const hrUser = await User.findOne({ role: ROLES.HR }).sort({ createdAt: 1 });
  const hrUserId = hrUser?._id || null;
  const hrUserName = hrUser?.name || 'HR Admin';

  // 1. Backfill shareable portalCredentials on existing seeded agencies if blank
  const existingSeedAgencies = await Agency.find({});
  for (const ag of existingSeedAgencies) {
    if (!ag.portalCredentials?.shareablePassword) {
      ag.portalCredentials = {
        loginEmail: ag.email,
        shareablePassword: ag.email.endsWith('@abcrecruitment.in') || ag.email.endsWith('@apexstaffing.in')
          ? 'AlphaAgency@2026'
          : `Alpha@${ag.agencyCode.replace(/[^A-Z0-9]/gi, '').slice(-4)}2026`,
        passwordUpdatedAt: ag.createdAt || new Date(),
      };
      await ag.save();
    }
  }

  // 2. Upsert all 15 Excel Recruitment Agencies + Dedicated Agency Portal Login Accounts
  const agencyByAlias = new Map();
  const createdAgenciesSummary = [];

  for (const spec of EXCEL_AGENCIES) {
    const normEmail = normalizeEmail(spec.email);
    let agency = await Agency.findOne({
      $or: [{ name: new RegExp(`^${spec.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }, { email: normEmail }],
    });

    if (!agency) {
      const agencyCode = await generateAgencyCode();
      let agencyUser = await User.findOne({ email: normEmail });
      if (!agencyUser) {
        agencyUser = await User.create({
          name: `${spec.name} Coordinator`,
          email: normEmail,
          passwordHash: await User.hashPassword(spec.password),
          role: ROLES.AGENCY,
          phone: spec.phone,
          designation: 'Recruitment Partner',
          department: 'Agency Partner',
          isActive: true,
          isActivated: true,
        });
      }

      agency = await Agency.create({
        agencyCode,
        name: spec.name,
        contactPerson: `${spec.name} Team`,
        email: normEmail,
        phone: spec.phone,
        city: spec.city,
        commissionTerms: 'Standard 8.33% of Annual CTC post 90 days retention',
        status: 'Active',
        allowSalaryDocumentView: false,
        portalCredentials: {
          loginEmail: normEmail,
          shareablePassword: spec.password,
          passwordUpdatedAt: new Date(),
        },
        userRef: agencyUser._id,
        createdBy: hrUserId,
        notes: 'Imported from Recruitment Agency Master Excel',
      });

      agencyUser.agencyRef = agency._id;
      await agencyUser.save();
      createdAgenciesSummary.push({ status: 'CREATED', agencyCode, name: agency.name, email: normEmail, password: spec.password });
    } else {
      // Ensure User exists and credentials are saved
      if (!agency.portalCredentials?.shareablePassword) {
        agency.portalCredentials = {
          loginEmail: agency.email,
          shareablePassword: spec.password,
          passwordUpdatedAt: new Date(),
        };
        await agency.save();
      }
      createdAgenciesSummary.push({
        status: 'EXISTING',
        agencyCode: agency.agencyCode,
        name: agency.name,
        email: agency.email,
        password: agency.portalCredentials.shareablePassword,
      });
    }

    for (const alias of spec.aliases) {
      agencyByAlias.set(alias.toLowerCase(), agency);
    }
  }

  // 3. Upsert all 141 Candidate Rows idempotently (by importBatch + importSlNo)
  let insertedCount = 0;
  let updatedCount = 0;
  const stageCounts = {};
  const sourceCounts = { Agency: 0, 'Employee Referral': 0, 'Direct Walk-in': 0 };

  for (const row of EXCEL_ROWS) {
    const [
      slNo,
      nameRaw,
      numberRaw,
      positionRaw,
      statusRaw,
      feedbackRaw,
      fromRaw,
      locationRaw,
      qualificationRaw,
      lastCompanyRaw,
      expRaw,
      relExpRaw,
      currCtcRaw,
      expCtcRaw,
      noticeRaw,
      relocateRaw,
      sourceRaw,
      mailRaw,
    ] = row;

    const { source, agency, referredByName } = classifySource(sourceRaw, agencyByAlias);
    const { stage, joiningStatus, joiningDate } = mapStageAndJoining(statusRaw, feedbackRaw);

    const cleanName = String(nameRaw || '').trim();
    const cleanPhone = String(numberRaw || '').trim();
    const primaryPhone = cleanPhone ? cleanPhone.split('/')[0].trim() : 'Not Provided';
    const normMob = cleanPhone ? normalizeMobile(primaryPhone) : `NA-SL${slNo}`;

    const cleanMail = String(mailRaw || '').trim().replace(/%20/g, '').replace(/\s+/g, '');
    const email =
      cleanMail && cleanMail.includes('@')
        ? normalizeEmail(cleanMail)
        : `notprovided.sl${String(slNo).padStart(3, '0')}@candidate.alphaelevators.local`;

    const position = String(positionRaw || '').trim() || 'General Technical';
    const department = inferDepartment(position);
    const location = String(locationRaw || '').trim() || String(fromRaw || '').trim() || 'Not Specified';
    const qualification = String(qualificationRaw || '').trim() || 'Not Specified';

    const remarksParts = [];
    if (statusRaw) remarksParts.push(`Excel Status: ${statusRaw}`);
    if (feedbackRaw) remarksParts.push(`Feedback: ${feedbackRaw}`);
    if (String(sourceRaw || '').includes('//')) remarksParts.push(`Multi-source tag: ${sourceRaw}`);
    if (currCtcRaw || expCtcRaw) remarksParts.push(`CTC (Raw): Current=${currCtcRaw || '—'}, Expected=${expCtcRaw || '—'}`);

    const payload = {
      name: cleanName,
      mobile: cleanPhone || 'Not Provided',
      normalizedMobile: normMob,
      email,
      location,
      fromLocation: String(fromRaw || '').trim(),
      qualification,
      experience: parseNum(expRaw),
      relevantExperience: parseNum(relExpRaw),
      currentCompany: String(lastCompanyRaw || '').trim(),
      currentSalary: parseSalary(currCtcRaw),
      expectedSalary: parseSalary(expCtcRaw),
      noticePeriod: String(noticeRaw || '').trim(),
      willingToRelocate: String(relocateRaw || '').trim(),
      applyingPosition: position,
      department,
      source,
      agencyRef: agency ? agency._id : null,
      agencyName: agency ? agency.name : '',
      referredByName,
      currentStage: stage,
      excelStatus: String(statusRaw || '').trim(),
      sharedFeedback: String(feedbackRaw || '').trim(),
      hrRemarks: remarksParts.join(' | '),
      joiningStatus,
      joiningDate,
      actualJoinedAt: stage === 'Joined' ? new Date('2026-12-09') : null,
      importBatch: IMPORT_BATCH,
      importSlNo: slNo,
      createdBy: hrUserId,
    };

    const existing = await Candidate.findOne({ importBatch: IMPORT_BATCH, importSlNo: slNo });
    if (existing) {
      Object.assign(existing, payload);
      if (!existing.candidateId) {
        existing.candidateId = await generateCandidateId(2026);
      }
      await existing.save();
      updatedCount += 1;
    } else {
      const candidateId = await generateCandidateId(2026);
      const created = await Candidate.create({ ...payload, candidateId });
      await CandidateStageHistory.create({
        candidateRef: created._id,
        candidateId,
        previousStage: 'New Application',
        newStage: stage,
        updatedBy: hrUserId,
        updatedByName: hrUserName,
        updatedByRole: ROLES.HR,
        remarks: `Imported from Agency Tracker Excel (Sl No #${slNo} | Source: ${sourceRaw || 'Direct'} | Excel Status: ${statusRaw || '—'}${feedbackRaw ? ` | Feedback: ${feedbackRaw}` : ''})`,
      });
      insertedCount += 1;
    }

    stageCounts[stage] = (stageCounts[stage] || 0) + 1;
    sourceCounts[source] = (sourceCounts[source] || 0) + 1;
  }

  console.log('\n=== RECRUITMENT AGENCIES SYNCED ===');
  for (const a of createdAgenciesSummary) {
    console.log(`  [${a.status}] ${a.agencyCode} | ${a.name.padEnd(18)} | ${a.email.padEnd(40)} | ${a.password}`);
  }
  console.log('\n=== CANDIDATES IMPORTED ===');
  console.log({ totalProcessed: EXCEL_ROWS.length, insertedCount, updatedCount, sourceCounts, stageCounts });

  await mongoose.disconnect();
}

runImport().catch(async (err) => {
  console.error('[Import Error]', err);
  await mongoose.disconnect();
  process.exit(1);
});
