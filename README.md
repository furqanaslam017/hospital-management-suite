# Hospital Management Suite

> ⚠️ **IMPORTANT**: This software is NOT certified for real medical use. Deployers are solely responsible for protecting patient data, ensuring HIPAA/GDPR compliance, and validating all medical data. This is a demonstration/example system for educational purposes.

A comprehensive hospital management system built with modern web technologies, featuring OPD management, pharmacy, laboratory, finance, and staff attendance modules.

## Features

### Hospital Module
- Patient registration and MR number generation
- OPD token management and queue display
- Doctor and department management
- Reception portal for quick patient check-in
- Staff attendance tracking
- Expense reporting

### Pharmacy Module
- Point-of-Sale (POS) with barcode scanning
- Inventory management with batch tracking
- Supplier management
- Sales history and analytics
- Credit customer management
- Thermal receipt printing

### Indoor Pharmacy
- Dedicated inpatient medication dispensing
- Ward-based inventory tracking
- Separate authentication context

### Laboratory Module
- Sample intake and tracking
- Test catalog with 500+ tests
- Result entry and report generation
- Patient appointment booking
- Staff attendance management
- Multi-language support (English/Urdu)

### Finance Module
- General ledger
- Daily transaction tracking
- Doctor commission reports
- Profit/loss analysis

### Realtime Biometric Attendance
- WebSocket-based biometric device integration
- Real-time attendance sync
- Device acknowledgment system

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, shadcn/ui, Tailwind CSS
- **Backend**: Express.js, MongoDB (Mongoose)
- **Desktop**: Electron
- **Real-time**: Socket.IO
- **PDF Generation**: jsPDF, PDFKit

## Screenshots

*Note: Screenshots show demo data only - no real patient information.*

- [Hospital Dashboard](#) - Patient overview, token management
- [Pharmacy POS](#) - Point-of-sale interface
- [Lab Module](#) - Sample tracking and results
- [Staff Attendance](#) - Biometric attendance dashboard

## Setup

### Prerequisites

- Node.js 18+ 
- MongoDB 6+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd hospital-management-suite
```

2. Install dependencies:
```bash
npm install
cd server && npm install
```

3. Configure environment:

Create `server/.env`:
```env
PORT=5002
HOSPITAL_MONGO_URI=mongodb://127.0.0.1:27017/hospital
JWT_SECRET=<generate-strong-secret>
MONGO_USE_TRANSACTIONS=false
CORS_WHITELIST=http://localhost:3000
NODE_ENV=development
```

Generate JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

4. Create first admin user:
```bash
cd server
npm run setup:admin
```

5. Start the application:

Development mode:
```bash
npm run dev
```

Production build:
```bash
npm run build
npm run dist:win
```

## Configuration

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 5002) |
| `HOSPITAL_MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Strong random secret for JWT signing |
| `CORS_WHITELIST` | Yes (production) | Comma-separated allowed origins |
| `NODE_ENV` | No | `development` or `production` |

### Default Credentials

After running `npm run setup:admin`, use the credentials you created during setup.

**WARNING**: Default passwords are NOT used. You must create your admin via the setup script.

## Usage

### Hospital Module
1. Login as admin
2. Register patients with MR numbers
3. Generate OPD tokens
4. Manage doctors and departments
5. View attendance and reports

### Pharmacy Module
1. Login as pharmacy admin
2. Add medicines to inventory
3. Configure suppliers
4. Process sales via POS
5. View analytics and reports

### Laboratory Module
1. Login as lab technician
2. Register patient appointments
3. Intake samples
4. Enter test results
5. Generate reports

## Security

- JWT-based authentication with required strong secrets
- Rate limiting on API endpoints
- CORS restriction to configured origins
- Input validation on all routes
- Error details hidden in production
- No default credentials - admin created via setup script

**Security Checklist for Production:**
- [ ] Use strong JWT_SECRET (min 32 chars, random)
- [ ] Configure CORS_WHITELIST to actual domain
- [ ] Set NODE_ENV=production
- [ ] Enable HTTPS
- [ ] Configure MongoDB authentication
- [ ] Enable MongoDB encryption at rest
- [ ] Implement regular backups
- [ ] Review and audit all API routes
- [ ] Enable audit logging
- [ ] Configure firewall rules

## Known Limitations

- No automated backup system (manual only)
- No password reset mechanism
- No two-factor authentication
- Limited input validation on some endpoints
- No comprehensive test coverage
- Dependency vulnerabilities (run `npm audit` in both root and server)
- Large bundle size (2.8MB main chunk) - needs code splitting
- No refresh token mechanism
- No API key rotation system

## Roadmap

- [ ] Comprehensive test suite
- [ ] Password reset via email
- [ ] Two-factor authentication
- [ ] Automated backup system
- [ ] Code splitting for smaller bundles
- [ ] Refresh token implementation
- [ ] Enhanced input validation
- [ ] API key rotation
- [ ] Enhanced audit logging
- [ ] Mobile-responsive improvements

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

This project is licensed under MIT License - see [LICENSE](LICENSE) file for details.

This is a permissive open-source license that allows:
- Commercial use
- Modification
- Distribution
- Private use
- Sublicensing (with different license)

## Support

For security issues, see [SECURITY.md](SECURITY.md).

For general questions, please open an issue on GitHub.

---

**Disclaimer**: This software is provided as-is for demonstration purposes. The authors assume no liability for any use of this software in production environments, especially for medical data management. Deployers must ensure compliance with all applicable regulations (HIPAA, GDPR, etc.) and are responsible for data security and patient privacy.
