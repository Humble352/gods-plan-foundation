-- =====================================================================
-- Official foundation content supplied by the foundation.
-- No impact figures, beneficiaries or completed projects are claimed.
-- =====================================================================

insert into public.projects (slug, title, subtitle, category, summary, description, activities, frequency, status, is_featured, sort_order) values
('hearts-of-hope', 'Hearts of Hope', 'Orphanage & Children''s Home Outreach', 'Child welfare',
 'Bringing food, essentials, learning materials and joy to children living in orphanages and children''s homes.',
 'Hearts of Hope is our outreach to orphanages and children''s homes. Each visit is planned with the home''s leadership to meet real, current needs — from groceries and hygiene products to learning materials and recreational activities that give children time to simply be children.',
 array['Food and groceries', 'Clothing and footwear', 'Hygiene products', 'Educational materials', 'Recreational activities'],
 'Quarterly (planned)', 'planned', true, 1),
('back-to-school', 'Back-to-School Initiative', 'Educational Support', 'Education',
 'Equipping students with the supplies, mentorship and — where funding allows — fee support they need to stay in school.',
 'The Back-to-School Initiative helps children and young people start each academic year prepared. We provide essential learning supplies, support with uniforms, educational mentorship, and targeted school-fee assistance where funding allows.',
 array['Exercise books and stationery', 'School bags and supplies', 'Uniform support', 'Educational mentorship', 'Targeted school-fee assistance (where funding allows)'],
 'Once or twice a year (planned)', 'planned', true, 2),
('future-leaders', 'Future Leaders Programme', 'Youth Mentorship & Development', 'Youth development',
 'Workshops and mentorship that build leadership, financial literacy, digital skills and entrepreneurial confidence in young people.',
 'The Future Leaders Programme invests in young people through practical workshops and mentorship — helping them discover their potential, plan their careers and gain skills for the modern economy.',
 array['Career guidance', 'Leadership development', 'Financial literacy', 'Digital skills', 'Entrepreneurship education', 'Personal development'],
 'Quarterly or periodic workshops (planned)', 'planned', true, 3),
('community-care', 'Community Care Initiative', 'Community Support & Relief', 'Community development',
 'Practical relief and support for vulnerable families and community improvement activities.',
 'The Community Care Initiative responds to the needs of vulnerable families and communities with practical support — food, clothing and hygiene kits — and community improvement activities carried out together with local leaders.',
 array['Food distribution', 'Clothing donations', 'Hygiene kits', 'Vulnerable-family support', 'Community improvement activities'],
 'As needs are identified', 'planned', false, 4),
('christmas-giving', 'Christmas Giving Project', 'End-of-Year Charity Outreach', 'Humanitarian support',
 'An end-of-year outreach sharing food, gifts, clothing and joy with children and families in need.',
 'The Christmas Giving Project closes each year with an outreach of love — sharing food, gifts, clothing and essential items, along with appropriate, well-supervised activities for children.',
 array['Food', 'Gifts', 'Clothing', 'Essential items', 'Appropriate children''s activities'],
 'Annually (planned)', 'planned', false, 5);

insert into public.team_members (name, position, responsibilities, sort_order) values
('Nancy Bempeh', 'President / Executive Director', 'Overall leadership, direction, representation and executive oversight.', 1),
('Samuel Asante', 'Vice President', 'Supports the President and coordinates the executive team.', 2),
(null, 'General Secretary', 'Administration, meeting agendas, minutes, correspondence and organisational records.', 3),
('Angelina Opoku', 'Treasurer', 'Budgets, donation records, expenditure records and financial reporting.', 4),
('Priscilla Boahen', 'Financial Secretary', 'Records contributions and all financial transactions.', 5),
('Aboagye Joseph', 'Director of Partnerships', 'Relationships with sponsors, donors, businesses, institutions and community partners.', 6),
('Samuel Asante', 'Director of Public Relations', 'Branding, public communications, social media and responsible documentation of activities.', 7),
('Mary Awaafo', 'Director of Welfare', 'Identifies needs, plans projects, coordinates outreach logistics and evaluates programme outcomes.', 8);

insert into public.site_settings (key, value, is_public) values
('contact', '{"email": "", "phone": "", "whatsapp": "", "address": "", "office_hours": ""}', true),
('social', '{"facebook": "", "instagram": "", "x": "", "linkedin": "", "youtube": "", "tiktok": ""}', true),
('organisation', '{"registration_status": "", "registration_number": "", "country": "Ghana"}', true),
('impact.highlights', '[]', true),
('finance.manual_donation', '{"bank": {"enabled": false, "bank_name": "", "account_name": "", "account_number": "", "branch": "", "swift": ""}, "momo": {"enabled": false, "network": "", "account_name": "", "number": ""}, "other": "", "reference_instructions": "Please use your full name and the project name as the payment reference."}', true)
on conflict (key) do nothing;
