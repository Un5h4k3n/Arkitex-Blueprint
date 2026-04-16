-- Seed data for company_personnel table
-- Adds some common stakeholders for Sabine Oil & Gas Corporation to be used in AI grounding

INSERT INTO company_personnel (id, company_id, name, role, email, seniority, expertise_notes, created_at, updated_at)
VALUES
  (gen_random_uuid(), 'org-781143', 'Doug Bert', 'Chief Operating Officer', 'doug.bert@sabineoil.com', 'executive', 'Oversees all field operations, drilling schedules, and supply chain logistics.', NOW(), NOW()),
  (gen_random_uuid(), 'org-781143', 'Sarah Jenkins', 'VP of Human Resources', 's.jenkins@sabineoil.com', 'executive', 'Lead on all HR software implementations, compliance with labor laws, and employee benefits optimization.', NOW(), NOW()),
  (gen_random_uuid(), 'org-781143', 'Marcus Thorne', 'Director of IT', 'mthorne@sabineoil.com', 'senior', 'Focuses on network security, infrastructure upgrades, and cloud migration initiatives.', NOW(), NOW()),
  (gen_random_uuid(), 'org-781143', 'Elena Rodriguez', 'Lead Compliance Officer', 'erodriguez@sabineoil.com', 'senior', 'Ensures OSHE compliance across all drilling sites and manages environmental reporting.', NOW(), NOW()),
  (gen_random_uuid(), 'org-781143', 'Mike Chang', 'Field Operations Manager', 'mike.chang@sabineoil.com', 'mid', 'Directly manages crews on site; key stakeholder for mobile technology deployment in the field.', NOW(), NOW());
