import { useEffect, useRef, useState } from 'react';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import {
  ArrowDown, ArrowRight, ArrowUpRight, Award, BriefcaseBusiness, Check,
  ChevronRight, FileText, GraduationCap, Image as ImageIcon, Menu, Target,
  Upload, X, Download, ExternalLink, Code2, Database, ChartNoAxesCombined, Eye
} from 'lucide-react';

GlobalWorkerOptions.workerSrc = pdfjsWorker;

const nav = [
  ['cover-letter', '01', 'Cover Letter'], ['resume', '02', 'Resume'],
  ['artifacts', '03', 'Artifacts'], ['goals', '04', 'Professional Goals'],
  ['work', '05', 'Work Samples'], ['assessment', '06', 'Career Readiness']
];

function UploadSlot({ label, hint, compact = false, accept = 'image/*,.pdf', className = '' }) {
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const selectFile = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    setFile(old => {
      if (old?.url) URL.revokeObjectURL(old.url);
      return { name: selected.name, url: URL.createObjectURL(selected), type: selected.type };
    });
  };
  return <div className={`upload-slot ${compact ? 'compact' : ''} ${className}`}>
    {file ? <>
      {file.type.startsWith('image/') ? <img className="file-preview" src={file.url} alt={`Preview of ${file.name}`} /> :
        <iframe className="file-preview" src={file.url} title={`Preview of ${file.name}`} />}
      <div className="file-toolbar"><span title={file.name}>{file.name}</span><button onClick={() => input.current?.click()}>Replace</button></div>
    </> : <button className="upload-empty" type="button" onClick={() => input.current?.click()}>
      <span className="upload-icon"><Upload size={20}/></span><strong>{label}</strong><span>{hint}</span><em>Select file</em>
    </button>}
    <input ref={input} type="file" accept={accept} onChange={selectFile} hidden />
  </div>;
}

function SectionHeader({ eyebrow, title, copy, number }) {
  return <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><p className="section-copy">{copy}</p></div><span className="section-number">{number}</span></div>;
}

function DocumentSection({ id, number, title, copy, file, onPreview }) {
  const fileUrl = file ? encodeURI(file) : null;
  return (
    <section id={id} className="page-section">
      <SectionHeader eyebrow={`Portfolio document · ${number}`} title={title} copy={copy} number={number} />
      <div className="document-wrap">
        {fileUrl ? (
          <div className="document-pdf-frame">
            <PdfCanvas fileUrl={fileUrl} title={title} targetWidth={900} />
            <button
              type="button"
              className="cert-preview-trigger"
              onClick={() => onPreview({ title, issuer: 'Original Portfolio Document', date: `Section ${number}`, file })}
              aria-label={`Preview ${title}`}
            >
              <span><Eye size={13}/> Preview full document</span>
            </button>
          </div>
        ) : (
          <UploadSlot label={`Insert original ${title.toLowerCase()}`} hint="Choose your existing PDF or image. The original document will be displayed without rewriting its content." />
        )}
        <div className="document-meta">
          <span>Original document presentation</span>
          {fileUrl ? (
            <span className="document-links">
              <a href={fileUrl} target="_blank" rel="noopener noreferrer">Open PDF <ExternalLink size={11}/></a>
              <a href={fileUrl} download>Download <Download size={11}/></a>
            </span>
          ) : (
            <span>PDF · JPG · PNG</span>
          )}
        </div>
      </div>
    </section>
  );
}

const isImageFile = (filePath = '') => /\.(png|jpe?g|webp|gif)$/i.test(filePath);

const certifications = [
  {
    title: 'CCE-CSG External Vice President',
    category: 'Certificate of Appreciation · 2nd Sem AY 2025–2026',
    issuer: 'University of Mindanao · CCE-CSG',
    date: 'September 30, 2026',
    file: '/documents/certifications/Hizo - E-VP.png'
  },
  {
    title: 'CCE-CSG Business Manager',
    category: 'Certificate of Appreciation · 1st Sem AY 2025–2026',
    issuer: 'University of Mindanao · CCE-CSG',
    date: 'September 30, 2026',
    file: '/documents/certifications/Hizo - BM.png'
  },
  {
    title: 'IT Specialist: Networking',
    category: 'Information Technology Specialist · ID: wN8XA-2F9s',
    issuer: 'Certiport · Pearson',
    date: 'December 16, 2025',
    file: '/documents/certifications/Networking.pdf'
  },
  {
    title: 'IT Specialist: HTML and CSS',
    category: 'Information Technology Specialist · ID: wqnaC-2Fvm',
    issuer: 'Certiport · Pearson',
    date: 'May 6, 2025',
    file: '/documents/certifications/Html and Css.pdf'
  },
  {
    title: 'IT Specialist: Databases',
    category: 'Information Technology Specialist · ID: wLQkn-FaGW',
    issuer: 'Certiport · Pearson',
    date: 'April 5, 2025',
    file: '/documents/certifications/Database.pdf'
  },
  {
    title: 'IT Specialist: Java',
    category: 'Information Technology Specialist · ID: GWFh-uS7m',
    issuer: 'Certiport · Pearson',
    date: 'March 6, 2024',
    file: '/documents/certifications/Java.pdf'
  }
];

function waitForPdfPreview(container) {
  const getStatus = () => container.dataset.printStatus;
  const getError = () => new Error(`Unable to render PDF preview: ${container.querySelector('canvas')?.getAttribute('aria-label') || 'document'}`);
  const status = getStatus();
  if (status === 'ready') return Promise.resolve();
  if (status === 'error') return Promise.reject(getError());

  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(() => {
      const currentStatus = getStatus();
      if (currentStatus === 'ready') {
        observer.disconnect();
        resolve();
      } else if (currentStatus === 'error') {
        observer.disconnect();
        reject(getError());
      }
    });
    observer.observe(container, { attributes: true, attributeFilter: ['data-print-status'] });
  });
}

function PdfCanvas({ fileUrl, title, targetWidth = 800, className = '' }) {
  const canvasRef = useRef(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let cancelled = false;
    let renderTask = null;
    let loadingTask = null;
    setStatus('loading');

    (async () => {
      try {
        loadingTask = getDocument({ url: fileUrl });
        const pdfDoc = await loadingTask.promise;
        if (cancelled) return;
        const page = await pdfDoc.getPage(1);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const scale = (targetWidth / baseViewport.width) * dpr;
        const viewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        const context = canvas.getContext('2d');
        renderTask = page.render({ canvasContext: context, viewport });
        await renderTask.promise;
        if (!cancelled) setStatus('ready');
      } catch (err) {
        if (!cancelled && err?.name !== 'RenderingCancelledException') {
          console.error('PDF preview error:', err);
          setStatus('error');
        }
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
      loadingTask?.destroy();
    };
  }, [fileUrl, targetWidth]);

  return (
    <div className={`pdf-canvas-box ${className}`} data-print-status={status}>
      {status === 'loading' && <span className="pdf-status">Loading certificate…</span>}
      {status === 'error' && <span className="pdf-status">Unable to preview PDF</span>}
      <canvas ref={canvasRef} aria-label={title} className={status === 'ready' ? 'is-ready' : ''} />
    </div>
  );
}

function CertificationCard({ cert, index, onPreview }) {
  const fileUrl = encodeURI(cert.file);
  const imageAsset = isImageFile(cert.file);
  return (
    <article className="artifact-card">
      <div className="cert-preview-wrap">
        {imageAsset ? (
          <img className="cert-image-preview" src={fileUrl} alt={`${cert.title} certificate`} loading="lazy" />
        ) : (
          <PdfCanvas fileUrl={fileUrl} title={`${cert.title} certificate`} targetWidth={520} />
        )}
        <button
          type="button"
          className="cert-preview-trigger"
          onClick={() => onPreview(cert)}
          aria-label={`Preview ${cert.title} certificate`}
        >
          <span><Eye size={13}/> Preview certificate</span>
        </button>
      </div>
      <div className="artifact-caption">
        <div className="artifact-eyebrow-row">
          <small>ARTIFACT {String(index + 1).padStart(2, '0')} · CERTIFICATION</small>
          <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="cert-open-link">
            {imageAsset ? 'Open image' : 'Open PDF'} <ExternalLink size={11}/>
          </a>
        </div>
        <h3>{cert.title}</h3>
        <p>{cert.category}</p>
        <div className="artifact-fields">
          <span>{cert.issuer}</span>
          <span>{cert.date}</span>
        </div>
      </div>
    </article>
  );
}

function CertificationModal({ cert, onClose }) {
  useEffect(() => {
    if (!cert) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [cert, onClose]);

  if (!cert) return null;
  const fileUrl = encodeURI(cert.file);
  const imageAsset = isImageFile(cert.file);

  return (
    <div className="cert-modal-backdrop" role="dialog" aria-modal="true" aria-label={cert.title} onClick={onClose}>
      <div className="cert-modal" onClick={(event) => event.stopPropagation()}>
        <div className="cert-modal-header">
          <div>
            <small>{cert.issuer}{cert.date ? ` · ${cert.date}` : ''}</small>
            <h3>{cert.title}</h3>
            {cert.description && <p className="cert-modal-desc">{cert.description}</p>}
          </div>
          <div className="cert-modal-controls">
            <a href={fileUrl} target="_blank" rel="noopener noreferrer">
              {imageAsset ? 'Open image' : 'Open PDF'} <ExternalLink size={14}/>
            </a>
            <button type="button" onClick={onClose} aria-label="Close preview">
              <X size={18}/>
            </button>
          </div>
        </div>
        <div className="cert-modal-body">
          {imageAsset ? (
            <img className="cert-modal-image" src={fileUrl} alt={cert.alt || `${cert.title} full preview`} />
          ) : (
            <PdfCanvas fileUrl={fileUrl} title={`${cert.title} full preview`} targetWidth={1200} className="cert-modal-canvas" />
          )}
        </div>
      </div>
    </div>
  );
}

const harvestwiseScreenshots = [
  {
    title: 'Login & Authentication',
    caption: 'Farmer account sign-in interface and language selection.',
    file: '/documents/projects/harvestwise/harvestwise-login.jpg',
    alt: 'HarvestWise mobile login screen with Bisaya language selector, email or mobile number input, password field, and Google sign-in option'
  },
  {
    title: 'Farmer Dashboard',
    caption: 'Overview of planting recommendations, crop profitability, and current market prices.',
    file: '/documents/projects/harvestwise/harvestwise-dashboard.jpg',
    alt: 'HarvestWise farmer dashboard showing personalized greeting, planting advisory prompt, estimated profit card for Ampalaya, and daily market prices'
  },
  {
    title: 'Price Monitoring',
    caption: 'Commodity price trends, historical prices, and forecast visualization.',
    file: '/documents/projects/harvestwise/harvestwise-price-monitoring.jpg',
    alt: 'HarvestWise price monitoring view for Atsal displaying market filters, historical price trend line, and 7-day price forecast tooltip'
  },
  {
    title: 'Production Analytics',
    caption: 'Historical vegetable production data and quarterly production comparisons.',
    file: '/documents/projects/harvestwise/harvestwise-production-analytics.jpg',
    alt: 'HarvestWise production analytics screen for Pipino showing seasonal supply pressure indicator and quarterly PSA production bar chart'
  },
  {
    title: 'Crop Management',
    caption: 'Farmer crop plans, planting schedules, and estimated financial returns.',
    file: '/documents/projects/harvestwise/harvestwise-crop-plans.jpg',
    alt: 'HarvestWise crop management screen listing planned and planted crops with harvest dates, current prices, and estimated profit ranges'
  },
  {
    title: 'Planting Calendar',
    caption: 'Calendar-based planting schedules, weather information, and agricultural events.',
    file: '/documents/projects/harvestwise/harvestwise-planting-calendar.jpg',
    alt: 'HarvestWise planting calendar for December 2026 displaying weather icons, scheduled planting dates, agricultural events, and weather advisories'
  }
];

const unizenScreenshots = [
  {
    title: 'Login & Authentication',
    caption: 'Secure sign-in interface for accessing the UNIZEN platform.',
    file: '/documents/projects/unizen/unizen-login.png',
    alt: 'UNIZEN login and authentication interface'
  },
  {
    title: 'Administrative Dashboard',
    caption: 'Centralized dashboard displaying asset indicators, employee information, approval workflows, and financial summaries.',
    file: '/documents/projects/unizen/unizen-dashboard.png',
    alt: 'UNIZEN administrative dashboard with asset, employee, approval, and financial summaries'
  },
  {
    title: 'Asset Management',
    caption: 'Central asset registry for searching, reviewing, registering, updating, and archiving organizational assets.',
    file: '/documents/projects/unizen/unizen-asset-management.png',
    alt: 'UNIZEN asset registry for managing organizational assets'
  },
  {
    title: 'Asset Details & QR Identification',
    caption: 'Detailed asset record displaying identification, financial information, lifecycle status, QR code, maintenance history, and available actions.',
    file: '/documents/projects/unizen/unizen-asset-details.png',
    alt: 'UNIZEN asset details with financial information, lifecycle status, QR code, and maintenance history'
  }
];

const unizenModules = [
  {
    title: 'Asset Management',
    features: ['Registration, records, and updates', 'Asset archiving', 'QR code identification']
  },
  {
    title: 'Maintenance Management',
    features: ['Maintenance schedules and tickets', 'Task assignments', 'Maintenance history']
  },
  {
    title: 'Asset Depreciation',
    features: ['Asset valuation and tracking', 'Straight-line method', 'Declining balance and units of production']
  },
  {
    title: 'Lifecycle Tracking',
    features: ['Asset status and condition', 'Transfers and asset history', 'Disposal management']
  },
  {
    title: 'Finance and Accounting',
    features: ['Asset and maintenance costing', 'Financial reporting', 'General ledger integration']
  }
];

const ecoretechScreenshots = [
  {
    title: 'Login & Authentication',
    caption: 'Separate sign-in access for authorized administrator and cashier users.',
    file: '/documents/projects/ecoretech/ecoretech-login.png',
    alt: 'Ecoretech Printing Shop login screen'
  },
  {
    title: 'Administrator Dashboard',
    caption: 'Business overview displaying sales summaries, inventory information, order statuses, and pending payments.',
    file: '/documents/projects/ecoretech/ecoretech-dashboard.png',
    alt: 'Ecoretech administrator dashboard with sales, inventory, orders, and pending payments'
  },
  {
    title: 'Job Order Management',
    caption: 'Centralized job order listing with order amounts, payment information, production status, and customer details.',
    file: '/documents/projects/ecoretech/ecoretech-job-order-management.png',
    alt: 'Ecoretech job order listing with sales, payment, and production details'
  },
  {
    title: 'Create New Job Order',
    caption: 'Order form for selecting customers, assigning production employees, adding items, setting deadlines, and recording payment information.',
    file: '/documents/projects/ecoretech/ecoretech-create-job-order.png',
    alt: 'Ecoretech create job order form showing order information, items, order summary, and payment information'
  },
  {
    title: 'Cashier Dashboard',
    caption: 'Cashier workspace for monitoring quotations, job orders, due dates, deliveries, and pending payments.',
    file: '/documents/projects/ecoretech/ecoretech-job-order.png',
    alt: 'Ecoretech cashier dashboard with quotations, job orders, deliveries, and pending payments'
  },
  {
    title: 'Quotation Management',
    caption: 'Interface for creating, reviewing, and managing customer quotations.',
    file: '/documents/projects/ecoretech/ecoretech-quotation.png',
    alt: 'Ecoretech quotation management screen'
  }
];

const ecoretechModules = [
  {
    title: 'Dashboard and Business Overview',
    features: ['Total sales and inventory items', 'Order status monitoring', 'Pending payment summaries']
  },
  {
    title: 'Job Order Management',
    features: ['Create orders with item and quantity details', 'Assign production employees', 'Track order status and payments']
  },
  {
    title: 'Quotation Management',
    features: ['Create customer quotations', 'Review details, items, and status', 'Convert quotations to job orders']
  },
  {
    title: 'Sales and Payment Management',
    features: ['Record customer payments', 'Monitor payment status and balances', 'Review transaction summaries']
  },
  {
    title: 'Inventory Management',
    features: ['Monitor products and supplies', 'Record stock-in and stock-out', 'Update, archive, and monitor critical stock']
  },
  {
    title: 'Customer and Product Management',
    features: ['Manage customer and employee records', 'Maintain product and service records', 'Manage categories and suppliers']
  },
  {
    title: 'Delivery Management',
    features: ['Monitor delivery records and status', 'Track order fulfillment']
  },
  {
    title: 'Reports Generation',
    features: ['Daily, weekly, and monthly reports', 'Date-range summaries', 'Sales, inventory, order, and employee reports']
  }
];

const ecoretechHighlights = [
  'Developed a standalone sales and inventory management application.',
  'Organized customer orders through a centralized job order workflow.',
  'Integrated quotation and job order management.',
  'Implemented inventory stock monitoring and transaction recording.',
  'Incorporated automated bulk-order discount computation.',
  'Designed separate administrator and cashier interfaces.',
  'Supported business reporting through date-range-based summaries.'
];

const ecoretechNotes = [
  {
    title: 'Role & Contributions',
    description: 'I contributed as one of the student developers involved in building the system for E-Coretech Printshop.'
  },
  {
    title: 'Technical Implementation',
    description: 'The standalone application uses PHP and Laravel with MySQL to support local sales, order, and inventory workflows.'
  },
  {
    title: 'Key Learning Outcomes',
    description: 'I strengthened my skills in system development, database management, business process automation, and translating organizational requirements into software solutions.'
  }
];

const projects = [
  { no:'01', title:'HarvestWise', subtitle:'Vegetable Market Intelligence and Risk-Based Planting Decision Support System for Davao City Farmers', description:'A decision support system designed to help vegetable farmers make informed planting decisions through market intelligence, price forecasting, supply analysis, and risk-based recommendations.', stack:['React PWA','FastAPI','Python','PostgreSQL','XGBoost'], features:['Price Monitoring Dashboard','Vegetable Price Forecasting','Supply Pressure Indicator','Break-even Calculator','Planting Risk Score','Risk-Based Planting Advisory'], notes:[{title:'Role & contributions',description:'Contributed to data preparation, forecasting, and risk-based planting recommendations.'},{title:'Technical implementation',description:'Used React, FastAPI, Python, PostgreSQL, and XGBoost for system development and predictive analytics.'},{title:'Key learning outcomes',description:'Strengthened my skills in business analytics, machine learning, and full-stack development.'}], icon:ChartNoAxesCombined, screenshots: harvestwiseScreenshots },
  {
    no: '02',
    title: 'UNIZEN',
    subtitle: 'An Office Property-Focused Enterprise Asset Management System',
    category: 'Enterprise Software / Web-Based Information System',
    description: 'A web-based, multi-tenant SaaS platform for managing office property assets from acquisition through disposal.',
    overview: 'Organizations need an organized way to track assets, monitor maintenance, manage asset costs, and maintain reliable financial records. UNIZEN brings asset records, maintenance schedules, depreciation tracking, and financial information together in one platform to improve visibility, operational efficiency, and accountability.',
    targetUsers: ['Super Administrator', 'Property Administrator', 'Maintenance Personnel', 'Accountant', 'Custodian'],
    stack: ['C#', 'ASP.NET Core MVC', 'SQL Server', 'Entity Framework Core', 'HTML · CSS · JavaScript', 'PayMongo API', 'Google OAuth 2.0', 'Gmail API / SMTP', 'QRCoder'],
    icon: Database,
    unizen: true,
    screenshots: unizenScreenshots,
    modules: unizenModules,
    highlights: [
      'Developed a multi-tenant web application.',
      'Implemented role-based access control.',
      'Maintained account activity logs and audit trails.',
      'Designed asset management and lifecycle tracking workflows.',
      'Integrated depreciation calculations with financial records.',
      'Implemented subscription management and PayMongo payment processing.',
      'Incorporated email verification and optional Google authentication.',
      'Generated QR codes for asset identification.'
    ]
  },
  {
    no: '03',
    title: 'Ecoretech',
    subtitle: 'Printing Shop Sales and Inventory Management System',
    category: 'Business Information System / Sales and Inventory Management',
    description: 'A standalone application developed to improve E-Coretech Printshop’s daily operations by integrating sales transactions, customer orders, quotations, and inventory monitoring.',
    overview: 'E-Coretech Printshop handles customer orders, printing services, inventory records, and business transactions. Managing these processes manually can create repetitive work, recording errors, and difficulty monitoring orders and stock. This standalone application brings sales, customer orders, inventory, and reporting together to improve operational efficiency and information management.',
    targetUsers: ['Administrator', 'Cashier'],
    stack: ['PHP', 'Laravel', 'MySQL'],
    icon: BriefcaseBusiness,
    ecoretech: true,
    screenshots: ecoretechScreenshots,
    modules: ecoretechModules,
    highlights: ecoretechHighlights,
    notes: ecoretechNotes
  }
];

function ProjectGallery({
  screenshots,
  onPreview,
  title = 'HarvestWise — System Screenshots',
  subtitle = "An inside look at the platform's interface, analytical dashboards, and farmer-oriented decision support features.",
  intro = 'HarvestWise is a vegetable market intelligence and risk-based planting decision support system designed to help farmers make more informed planting decisions through market trends, production insights, price forecasting, and crop planning.',
  projectName = 'HarvestWise',
  variant = '',
  titleId = 'hw-gallery-title'
}) {
  const isHarvestWise = !variant;
  const screenshotsPerPage = isHarvestWise ? 2 : 1;
  const screenshotPages = [];
  for (let i = 0; i < screenshots.length; i += screenshotsPerPage) screenshotPages.push(screenshots.slice(i, i + screenshotsPerPage));
  const renderScreenshot = (shot) => (
    <figure className="hw-shot-card" key={shot.file}>
      <button
        type="button"
        className="hw-shot-button"
        onClick={() => onPreview({ title: shot.title, issuer: `${projectName} â€” System Screenshot`, description: shot.caption, file: shot.file, alt: shot.alt })}
        aria-label={`View full screenshot of ${shot.title}`}
      >
        <div className="hw-shot-frame">
          <img src={encodeURI(shot.file)} alt={shot.alt} loading="lazy" />
          <span className="hw-shot-badge"><Eye size={12}/> Enlarge</span>
        </div>
        <figcaption className="hw-shot-caption">
          <strong>{shot.title}</strong>
          <span>{shot.caption}</span>
        </figcaption>
      </button>
    </figure>
  );
  return (
    <section className={`hw-gallery ${variant}`} aria-labelledby={titleId}>
      <div className="hw-gallery-header">
        <p className="mini-label">SYSTEM INTERFACE GALLERY</p>
        <h4 id={titleId}>{title}</h4>
        <p className="hw-gallery-subtitle">{subtitle}</p>
        {intro && <p className="hw-gallery-intro">{intro}</p>}
      </div>
      <div className="hw-gallery-pages">
        {screenshotPages.map((page, index) => (
          <div className="hw-gallery-page" key={`${projectName.toLowerCase()}-gallery-page-${index}`}>
            <div className="hw-gallery-grid">{page.map(renderScreenshot)}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function EcoretechModules({ project }) {
  return (
    <section className="ecoretech-content-section">
      <div className="ecoretech-section-heading">
        <p className="mini-label">CORE MODULES</p>
        <h4>Connected workflows for printshop operations.</h4>
      </div>
      <div className="ecoretech-modules-grid">
        {project.modules.map((module, index) => (
          <article className="ecoretech-module-card" key={module.title}>
            <span className="ecoretech-module-number">{String(index + 1).padStart(2, '0')}</span>
            <h5>{module.title}</h5>
            <ul>{module.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
          </article>
        ))}
      </div>
    </section>
  );
}

function EcoretechHighlightsAndReflections({ project }) {
  return <>
    <section className="ecoretech-content-section">
      <div className="ecoretech-section-heading">
        <p className="mini-label">DEVELOPMENT HIGHLIGHTS</p>
        <h4>Practical support for day-to-day operations.</h4>
      </div>
      <ul className="ecoretech-highlights">
        {project.highlights.map(highlight => <li key={highlight}><Check size={14}/>{highlight}</li>)}
      </ul>
    </section>
    <section className="ecoretech-content-section ecoretech-reflections-section">
      <div className="ecoretech-section-heading">
        <p className="mini-label">PROJECT REFLECTION</p>
        <h4>My role and learning.</h4>
      </div>
      <div className="ecoretech-reflections">
        {project.notes.map(note => (
          <article className="ecoretech-reflection-card" key={note.title}>
            <h5>{note.title}</h5>
            <p>{note.description}</p>
          </article>
        ))}
      </div>
    </section>
  </>;
}

function ProjectCard({ project, onPreview }) {
  const Icon = project.icon;
  const hasScreenshots = Boolean(project.screenshots?.length);
  const projectNotes = project.notes || [
    { title: 'Role & contributions', description: 'Add a concise personal reflection.' },
    { title: 'Technical implementation', description: 'Add a concise personal reflection.' },
    { title: 'Key learning outcomes', description: 'Add a concise personal reflection.' }
  ];
  return (
    <article className={`project-card ${project.unizen ? 'unizen-project-card' : ''} ${project.ecoretech ? 'ecoretech-project-card' : ''}`}>
      <div className={`project-print-page ${project.ecoretech ? 'ecoretech-page-one' : ''}`}>
      <div className="project-summary">
        <div className="project-intro">
          <div className={project.unizen ? 'unizen-intro-copy' : 'project-intro-copy'}>
            <div className="project-topline">
              <span className="project-pill">PROJECT {project.no}</span>
              <Icon size={19} className="faded-icon"/>
            </div>
            {project.category && <p className={project.ecoretech ? 'ecoretech-category' : 'unizen-category'}>{project.category}</p>}
            <h3>{project.title}</h3>
            <p className="project-subtitle">{project.subtitle}</p>
            <p className="project-description">{project.description}</p>
          </div>
          <div className={project.unizen ? 'unizen-tech-snapshot' : 'project-tech-snapshot'}>
            <div className="stack-label">{project.unizen || project.ecoretech ? 'TECHNOLOGY SNAPSHOT' : 'TECHNOLOGY STACK'}</div>
            <div className="tag-list">{project.stack.map(item=><span key={item}>{item}</span>)}</div>
          </div>
        </div>
        {project.unizen ? (
          <div className="project-details unizen-details">
            <section className="unizen-overview">
              <p className="mini-label">PROJECT OVERVIEW</p>
              <p>{project.overview}</p>
            </section>
            <section className="unizen-targets">
              <p className="mini-label">DESIGNED FOR</p>
              <div className="unizen-user-list">{project.targetUsers.map(user => <span key={user}>{user}</span>)}</div>
            </section>
            <section className="unizen-highlights">
              <p className="mini-label">DEVELOPMENT HIGHLIGHTS</p>
              <ul>{project.highlights.map(highlight => <li key={highlight}><Check size={14}/>{highlight}</li>)}</ul>
            </section>
          </div>
        ) : project.ecoretech ? (
          <div className="project-details ecoretech-details">
            <section className="ecoretech-overview">
              <p className="mini-label">PROJECT OVERVIEW</p>
              <p>{project.overview}</p>
            </section>
            <section className="ecoretech-targets">
              <p className="mini-label">DESIGNED FOR</p>
              <div className="ecoretech-user-list">{project.targetUsers.map(user => <span key={user}>{user}</span>)}</div>
            </section>
          </div>
        ) : (
          <div className="project-details">
            {!hasScreenshots && <UploadSlot compact label="Add primary system screenshot" hint="Dashboard, interface, or analytics visualization" accept="image/*"/>}
            <div className={`project-detail-grid ${hasScreenshots ? 'no-upload' : ''}`}>
              <div>
                <p className="mini-label">MAJOR FEATURES</p>
                <ul className="feature-list">{project.features.map(feature=><li key={feature}><Check size={14}/>{feature}</li>)}</ul>
              </div>
              <div className="project-notes">
                {projectNotes.map(note => <div key={note.title}><strong>{note.title}</strong><span>{note.description}</span></div>)}
                <a href="#contact" className="repo-link">Add repository or live link <ExternalLink size={14}/></a>
              </div>
            </div>
          </div>
        )}
      </div>
      {project.unizen && <>
        <section className="unizen-content-section">
          <div className="unizen-section-heading">
            <p className="mini-label">CORE MODULES</p>
            <h4>One platform for the asset lifecycle.</h4>
          </div>
          <div className="unizen-modules-grid">
            {project.modules.map((module, index) => (
              <article className="unizen-module-card" key={module.title}>
                <span className="unizen-module-number">{String(index + 1).padStart(2, '0')}</span>
                <h5>{module.title}</h5>
                <ul>{module.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
              </article>
            ))}
          </div>
        </section>
      </>}
      {project.ecoretech && <EcoretechModules project={project} />}
      </div>
      <div className={`project-print-page ${project.ecoretech ? 'ecoretech-page-two' : ''}`}>
      {hasScreenshots && (
        <ProjectGallery
          screenshots={project.screenshots}
          onPreview={onPreview}
          {...(project.unizen ? {
            title: 'UNIZEN — System Interface',
            subtitle: 'An overview of the platform’s interface, asset management workflows, and administrative dashboard.',
            intro: '',
            projectName: 'UNIZEN',
            variant: 'unizen-gallery',
            titleId: 'unizen-gallery-title'
          } : project.ecoretech ? {
            title: 'ECORETECH — System Interface',
            subtitle: 'A visual walkthrough of the sales, order processing, inventory, and business management features developed for E-Coretech Printshop.',
            intro: '',
            projectName: 'Ecoretech',
            variant: 'ecoretech-gallery',
            titleId: 'ecoretech-gallery-title'
          } : {})}
        />
      )}
      {project.ecoretech && <EcoretechHighlightsAndReflections project={project} />}
      </div>
    </article>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCert, setActiveCert] = useState(null);
  const [printStatus, setPrintStatus] = useState('idle');

  const handlePrint = async () => {
    setPrintStatus('preparing');
    try {
      await Promise.all(
        Array.from(document.querySelectorAll('.pdf-canvas-box')).map(waitForPdfPreview)
      );
      const images = Array.from(document.images);
      images.forEach((image) => {
        image.loading = 'eager';
      });
      await Promise.all(images.map((image) => image.decode()));
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      setPrintStatus('printing');
      window.print();
      setPrintStatus('idle');
    } catch (error) {
      console.error('Unable to prepare portfolio for printing:', error);
      setPrintStatus('error');
    }
  };

  return <div className="app-shell">
    <header className="site-header"><div className="nav-inner"><a href="#cover" className="brand"><span>CP</span> CAREER PORTFOLIO</a><nav className="desktop-nav">{nav.map(([id,n,label])=><a key={id} href={`#${id}`}><small>{n}</small>{label}</a>)}</nav><button className="menu-toggle" onClick={()=>setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen}>{menuOpen?<X/>:<Menu/>}</button></div>{menuOpen&&<nav className="mobile-nav">{nav.map(([id,n,label])=><a key={id} href={`#${id}`} onClick={()=>setMenuOpen(false)}><span>{n}</span>{label}</a>)}</nav>}</header>
    <main>
      <section id="cover" className="cover-section"><div className="cover-grid"/><div className="cover-orbit orbit-one"/><div className="cover-orbit orbit-two"/><div className="cover-inner"><div className="cover-copy"><div className="cover-kicker"><i/> PROFESSIONAL EDITION · ACADEMIC YEAR 2025–2026</div><h1>Career<br/><span>Portfolio</span></h1><div className="cover-info"><div><p className="muted-label">PRESENTED BY</p><h2>Rechelle Ann Hizo</h2><p className="cover-sub">Business Analytics Student</p></div><div className="degree-info"><p>Bachelor of Science in Information Technology</p><strong>Business Analytics</strong><p>University of Mindanao<br/>College of Computing Education</p></div></div></div><div className="portrait-frame"><div className="portrait-border"/><div className="portrait-upload"><img className="portrait-image" src={encodeURI('/documents/profile pictures/Profile.png')} alt="Rechelle Ann Hizo"/></div><div className="portrait-arrow"><ArrowDown size={30}/></div></div></div><a href="#contents" className="scroll-cue">SCROLL TO EXPLORE <ArrowDown size={14}/></a></section>
      <section id="contents" className="page-section contents-section"><SectionHeader eyebrow="Portfolio index" title="Table of Contents" copy="A structured overview of the documents, evidence, goals, projects, and assessments included in this professional portfolio." number="00"/><div className="contents-grid">{nav.map(([id,n,label],i)=><a href={`#${id}`} key={id} className="contents-link"><span>{n}</span><strong>{label}</strong><small>{String(i+3).padStart(2,'0')}</small><ChevronRight size={17}/></a>)}</div><p className="contents-note"><strong>Document note:</strong> Page references are designed to be updated as additional portfolio pages are inserted.</p></section>
      <DocumentSection id="cover-letter" number="01" title="Cover Letter" copy="A dedicated presentation area for the student's original cover letter, without altering its wording, formatting, or intent." file="/documents/coverletter/Hizo_CoverLetter_735.pdf" onPreview={setActiveCert}/>
      <DocumentSection id="resume" number="02" title="Resume" copy="Present the original resume in its intended proportions. Additional resume pages can be inserted using the same document layout." file="/documents/resume/Hizo_Resume_735.pdf" onPreview={setActiveCert}/>
      <section id="artifacts" className="page-section"><SectionHeader eyebrow="Academic & professional evidence · 03" title="Artifacts and Evidences" copy="A curated record of verified learning, participation, recognition, technical work, and professional development." number="03"/><div className="artifact-grid">{certifications.map((cert, i) => <CertificationCard key={cert.file} cert={cert} index={i} onPreview={setActiveCert} />)}</div><p className="section-footnote">Add additional artifact cards as needed. Use only genuine certificates, achievements, and supporting evidence.</p></section>
      <section id="goals" className="page-section goals-section"><SectionHeader eyebrow="Career direction · 04" title="Professional Goals" copy="A forward-looking plan for translating academic preparation into meaningful professional growth." number="04"/><div className="vision-panel"><div><Target size={26}/><p className="mini-label">PROFESSIONAL VISION</p><h3>Build a career where technology meets analytical thinking.</h3></div><p>My goal is to contribute to data-informed decisions and practical digital solutions through continuous learning, thoughtful problem-solving, and meaningful work.</p></div><div className="goal-columns"><div className="goal-card"><p className="mini-label">01 / SHORT-TERM GOALS</p><h3>Build a strong foundation.</h3><ul>{['Complete the BSIT degree','Gain industry experience through OJT','Strengthen technical and analytical skills','Build a strong professional portfolio','Work with real-world projects and datasets'].map(x=><li key={x}><Check size={15}/>{x}</li>)}</ul></div><div className="goal-card"><p className="mini-label">02 / LONG-TERM GOALS</p><h3>Grow with purpose.</h3><ul>{['Build a career in Business or Data Analytics','Develop BI and predictive analytics expertise','Pursue continuous professional development','Explore data-driven technology industries','Consider further education and specialization'].map(x=><li key={x}><Check size={15}/>{x}</li>)}</ul></div></div><div className="career-targets"><p className="mini-label">TARGET CAREER OPPORTUNITIES</p><div className="tag-list">{['Data Analyst','Business Analyst','Business Intelligence Analyst','Junior Data Scientist','Data Visualization Specialist','Full-Stack Developer'].map(x=><span key={x}>{x}</span>)}</div></div><div className="roadmap"><p className="mini-label">PROFESSIONAL DEVELOPMENT ROADMAP</p><div className="roadmap-items">{[['01','Strengthen core skills','Continue developing technical, analytical, and communication skills.'],['02','Gain practical experience','Apply classroom knowledge to real projects and workplace challenges.'],['03','Build specialization','Develop deeper expertise in analytics, BI, and predictive modeling.'],['04','Advance professionally','Pursue meaningful roles, certifications, and lifelong learning.']].map(([n,t,d])=><div className="roadmap-item" key={n}><span>{n}</span><div><strong>{t}</strong><p>{d}</p></div></div>)}</div></div></section>
      <section id="work" className="page-section work-section"><SectionHeader eyebrow="Selected academic work · 05" title="Work Samples" copy="A selection of academic and technical projects that demonstrate application development, data analytics, and problem-solving." number="05"/><div className="projects-list">{projects.map(p=><ProjectCard key={p.no} project={p} onPreview={setActiveCert}/>)}</div></section>
      <section id="assessment" className="page-section"><SectionHeader eyebrow="Professional evaluation · 06" title="Career Readiness Assessment" copy="Present the results of a completed career readiness assessment and reflect on strengths and areas for development." number="06"/><div className="assessment-grid"><div className="assessment-upload"><div className="document-pdf-frame"><PdfCanvas fileUrl="/documents/career_readiness/UMEduMetrics_HIZO.pdf" title="Work Career Readiness Test" targetWidth={800} /><button type="button" className="cert-preview-trigger" onClick={() => setActiveCert({ title: 'Work Career Readiness Test', issuer: 'University of Mindanao · UMEduMetrics', date: 'November 26, 2026', file: '/documents/career_readiness/UMEduMetrics_HIZO.pdf' })} aria-label="Preview Career Readiness Assessment"><span><Eye size={13}/> Preview full document</span></button></div><div className="document-meta"><span className="document-links"><a href="/documents/career_readiness/UMEduMetrics_HIZO.pdf" target="_blank" rel="noopener noreferrer">Open PDF <ExternalLink size={11}/></a><a href="/documents/career_readiness/UMEduMetrics_HIZO.pdf" download>Download <Download size={11}/></a></span></div></div><div className="assessment-info"><div className="assessment-stat"><Award size={25}/><div><small>OVERALL RESULT / SCORE</small><strong>100% · Highly Proficient (224 / 225)</strong></div></div>{[['Assessment title','Work Career Readiness Test (21st Century Skills & Career Readiness Assessment)'],['Assessment provider','University of Mindanao · UMEduMetrics'],['Date conducted','November 26, 2026']].map(([a,b])=><div className="assessment-line" key={a}><small>{a}</small><span>{b}</span></div>)}<div className="assessment-reflection"><strong>Reflection and action plan</strong><p>Achieved 100% (15/15) across 14 of 15 competencies—led by Creative Problem Solving, Critical Thinking, and Decision Making—and 93% (14/15) in Teamwork. Moving forward, I aim to apply these analytical and problem-solving strengths in OJT and collaborative analytics work while continuing to strengthen team coordination.</p></div></div></div></section>
      <section id="contact" className="contact-section"><div className="contact-inner"><div><p className="eyebrow">THANK YOU FOR REVIEWING</p><h2>Let's build<br/><span>what's next.</span></h2><p className="contact-copy">Thank you for taking the time to explore my academic and professional portfolio.</p></div><div className="contact-card"><p className="mini-label">PORTFOLIO OWNER</p><h3>Rechelle Ann Hizo</h3><p>BS Information Technology · Business Analytics</p><a href="mailto:rechelleannhizo02@gmail.com">rechelleannhizo02@gmail.com <ArrowUpRight size={16}/></a><button onClick={handlePrint} className="print-button" disabled={printStatus === 'preparing' || printStatus === 'printing'} aria-busy={printStatus === 'preparing' || printStatus === 'printing'}><Download size={15}/>{printStatus === 'preparing' || printStatus === 'printing' ? 'Preparing print…' : 'Print / Save Portfolio as PDF'}</button>{printStatus === 'error' && <p className="print-status" role="alert">Some documents or images could not be loaded. Check the browser console and try again.</p>}</div></div></section>
    </main>
    <footer className="site-footer"><span>© 2026 Rechelle Ann Hizo</span><span>CAREER PORTFOLIO · BUSINESS ANALYTICS</span><a href="#cover">BACK TO TOP ↑</a></footer>
    <CertificationModal cert={activeCert} onClose={() => setActiveCert(null)} />
  </div>;
}
