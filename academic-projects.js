/**
 * HyreBit Academic Project Program 2026-27 (academic-projects.js)
 *
 * CONFIGURATION REQUIRED FOR WHATSAPP:
 * Set `whatsappNumber` below (digits with country code, e.g. '919876543210')
 * OR set `HYREBIT_WHATSAPP_NUMBER` in Vercel Environment Variables /
 * `academic_whatsapp_number` in Firestore `app_settings/config`.
 * Leave empty ('') when no verified business number is configured yet.
 */
window.HYREBIT_ACADEMIC_CONFIG = {
  whatsappNumber: '', // PLACEHOLDER: Replace with verified HyreBit business WhatsApp number (e.g. '91XXXXXXXXXX')
  enquiryEndpoint: '/api/submitAcademicEnquiry',
};

(function () {
  const PACKAGE_DATA = {
    basic: {
      formValue: 'Basic – ₹3,500',
      label: 'Basic Project Package',
      price: '₹3,500',
    },
    professional: {
      formValue: 'Professional – ₹5,000',
      label: 'Professional Project Package',
      price: '₹5,000',
    },
    premium: {
      formValue: 'Premium – ₹6,500',
      label: 'Premium Project Package',
      price: '₹6,500',
    },
  };

  function getPackageByFormValue(val) {
    const entries = Object.values(PACKAGE_DATA);
    return entries.find((item) => item.formValue === val) || PACKAGE_DATA.professional;
  }

  function buildWhatsAppMessage({ name, packageValue, college }) {
    const pkg = getPackageByFormValue(packageValue);
    const cleanName = (name || '').trim() || '[Student Name]';
    const cleanCollege = (college || '').trim() || '[College Name]';
    return [
      'Hello HyreBit Team!',
      '',
      'I am interested in your BCA Final Year Project Program 2026–27.',
      '',
      `Name: ${cleanName}`,
      `Package: ${pkg.label}`,
      `Price: ${pkg.price}`,
      `College: ${cleanCollege}`,
      '',
      'Please share more details.',
    ].join('\n');
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }

    // 1. Mobile Navigation Drawer
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const menuIconOpen = document.getElementById('menu-icon-open');
    const menuIconClose = document.getElementById('menu-icon-close');

    if (mobileMenuBtn && mobileMenu) {
      const closeMenu = () => {
        mobileMenu.classList.add('hidden');
        mobileMenu.classList.remove('flex');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        if (menuIconOpen && menuIconClose) {
          menuIconOpen.classList.remove('hidden');
          menuIconClose.classList.add('hidden');
        }
      };

      mobileMenuBtn.addEventListener('click', () => {
        const isHidden = mobileMenu.classList.contains('hidden');
        mobileMenu.classList.toggle('hidden');
        mobileMenu.classList.toggle('flex');
        mobileMenuBtn.setAttribute('aria-expanded', String(isHidden));
        if (menuIconOpen && menuIconClose) {
          menuIconOpen.classList.toggle('hidden');
          menuIconClose.classList.toggle('hidden');
        }
      });

      mobileMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMenu);
      });
    }

    // 2. Enquiry & WhatsApp State Synchronization
    const form = document.getElementById('academic-enquiry-form');
    const packageSelect = document.getElementById('preferredPackage');
    const waPackageSelect = document.getElementById('wa-package-select');
    const fullNameInput = document.getElementById('fullName');
    const collegeInput = document.getElementById('collegeName');
    const waPreviewEl = document.getElementById('wa-message-preview');
    const waActionBtn = document.getElementById('wa-send-btn');
    const waCopyBtn = document.getElementById('wa-copy-btn');
    const waFinalBtn = document.getElementById('final-wa-btn');
    const waConfigNotice = document.getElementById('wa-config-notice');

    let resolvedWhatsappNumber = String(window.HYREBIT_ACADEMIC_CONFIG.whatsappNumber || '').replace(/\D/g, '');

    function updateWhatsAppStatusUI() {
      const configured = resolvedWhatsappNumber.length >= 10;
      if (waConfigNotice) {
        if (configured) {
          waConfigNotice.classList.add('hidden');
        } else {
          waConfigNotice.classList.remove('hidden');
        }
      }
      if (waPreviewEl) {
        waPreviewEl.textContent = buildWhatsAppMessage({
          name: fullNameInput ? fullNameInput.value : '',
          packageValue: (waPackageSelect && waPackageSelect.value) || (packageSelect && packageSelect.value) || PACKAGE_DATA.professional.formValue,
          college: collegeInput ? collegeInput.value : '',
        });
      }
    }

    // Fetch public non-secret runtime WhatsApp number if configured on backend
    fetch(window.HYREBIT_ACADEMIC_CONFIG.enquiryEndpoint, { method: 'GET' })
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => {
        if (cfg && cfg.whatsappConfigured && cfg.whatsappNumber) {
          resolvedWhatsappNumber = String(cfg.whatsappNumber).replace(/\D/g, '');
          updateWhatsAppStatusUI();
        }
      })
      .catch(() => {
        // Non-blocking: UI falls back gracefully when local static server runs without API
      });

    if (packageSelect && waPackageSelect) {
      packageSelect.addEventListener('change', () => {
        waPackageSelect.value = packageSelect.value;
        updateWhatsAppStatusUI();
      });
      waPackageSelect.addEventListener('change', () => {
        packageSelect.value = waPackageSelect.value;
        updateWhatsAppStatusUI();
      });
    }
    if (fullNameInput) fullNameInput.addEventListener('input', updateWhatsAppStatusUI);
    if (collegeInput) collegeInput.addEventListener('input', updateWhatsAppStatusUI);
    updateWhatsAppStatusUI();

    // 3. Package CTA Buttons -> Select Package + Scroll to Form
    document.querySelectorAll('[data-select-package]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const key = btn.getAttribute('data-select-package');
        const pkg = PACKAGE_DATA[key];
        if (pkg) {
          if (packageSelect) packageSelect.value = pkg.formValue;
          if (waPackageSelect) waPackageSelect.value = pkg.formValue;
          updateWhatsAppStatusUI();
        }
        const enquirySection = document.getElementById('enquiry');
        if (enquirySection) {
          e.preventDefault();
          enquirySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setTimeout(() => {
            if (fullNameInput) fullNameInput.focus({ preventScroll: true });
          }, 450);
        }
      });
    });

    // 4. WhatsApp Enquiry Launcher & Copy Fallback
    function triggerWhatsApp() {
      const msg = buildWhatsAppMessage({
        name: fullNameInput ? fullNameInput.value : '',
        packageValue: (waPackageSelect && waPackageSelect.value) || (packageSelect && packageSelect.value) || PACKAGE_DATA.professional.formValue,
        college: collegeInput ? collegeInput.value : '',
      });

      if (resolvedWhatsappNumber.length >= 10) {
        const url = `https://wa.me/${resolvedWhatsappNumber}?text=${encodeURIComponent(msg)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        if (waConfigNotice) {
          waConfigNotice.classList.remove('hidden');
          waConfigNotice.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }

    if (waActionBtn) waActionBtn.addEventListener('click', triggerWhatsApp);
    if (waFinalBtn) {
      waFinalBtn.addEventListener('click', (e) => {
        if (resolvedWhatsappNumber.length >= 10) {
          e.preventDefault();
          triggerWhatsApp();
        }
      });
    }

    if (waCopyBtn) {
      waCopyBtn.addEventListener('click', async () => {
        const msg = buildWhatsAppMessage({
          name: fullNameInput ? fullNameInput.value : '',
          packageValue: (waPackageSelect && waPackageSelect.value) || (packageSelect && packageSelect.value) || PACKAGE_DATA.professional.formValue,
          college: collegeInput ? collegeInput.value : '',
        });
        try {
          await navigator.clipboard.writeText(msg);
          const original = waCopyBtn.textContent;
          waCopyBtn.textContent = 'Message Copied!';
          setTimeout(() => {
            waCopyBtn.textContent = original;
          }, 2200);
        } catch (_) {}
      });
    }

    // 5. Form Validation & Secure Backend Submission
    const submitBtn = document.getElementById('enquiry-submit-btn');
    const statusBanner = document.getElementById('enquiry-status-banner');
    const statusTitle = document.getElementById('enquiry-status-title');
    const statusDesc = document.getElementById('enquiry-status-desc');

    function setFieldError(id, msg) {
      const errEl = document.getElementById(`${id}-error`);
      const inputEl = document.getElementById(id);
      if (errEl) {
        if (msg) {
          errEl.textContent = msg;
          errEl.classList.remove('hidden');
        } else {
          errEl.textContent = '';
          errEl.classList.add('hidden');
        }
      }
      if (inputEl) {
        if (msg) {
          inputEl.setAttribute('aria-invalid', 'true');
          inputEl.classList.add('border-rose-500');
        } else {
          inputEl.removeAttribute('aria-invalid');
          inputEl.classList.remove('border-rose-500');
        }
      }
    }

    function showBanner(type, title, desc) {
      if (!statusBanner || !statusTitle || !statusDesc) return;
      statusBanner.classList.remove(
        'hidden',
        'bg-emerald-50',
        'border-emerald-200',
        'text-emerald-900',
        'bg-rose-50',
        'border-rose-200',
        'text-rose-900'
      );
      if (type === 'success') {
        statusBanner.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-900');
      } else {
        statusBanner.classList.add('bg-rose-50', 'border-rose-200', 'text-rose-900');
      }
      statusTitle.textContent = title;
      statusDesc.textContent = desc;
      statusBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    if (form && submitBtn) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (statusBanner) statusBanner.classList.add('hidden');

        const fullName = (document.getElementById('fullName').value || '').trim();
        const phone = (document.getElementById('phone').value || '').trim();
        const email = (document.getElementById('email').value || '').trim();
        const collegeName = (document.getElementById('collegeName').value || '').trim();
        const course = document.getElementById('course').value;
        const academicYear = (document.getElementById('academicYear').value || '').trim();
        const preferredPackage = document.getElementById('preferredPackage').value;
        const preferredDomain = document.getElementById('preferredDomain').value;
        const message = (document.getElementById('message').value || '').trim();
        const website = (document.getElementById('website').value || '').trim();

        let hasErrors = false;
        const phoneDigits = phone.replace(/\D/g, '');
        const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        if (fullName.length < 2) {
          setFieldError('fullName', 'Please enter your full name (at least 2 characters).');
          hasErrors = true;
        } else {
          setFieldError('fullName', '');
        }

        if (phoneDigits.length < 10 || phoneDigits.length > 15) {
          setFieldError('phone', 'Please enter a valid 10-digit phone number.');
          hasErrors = true;
        } else {
          setFieldError('phone', '');
        }

        if (!emailValid) {
          setFieldError('email', 'Please enter a valid email address.');
          hasErrors = true;
        } else {
          setFieldError('email', '');
        }

        if (collegeName.length < 2) {
          setFieldError('collegeName', 'Please enter your college name.');
          hasErrors = true;
        } else {
          setFieldError('collegeName', '');
        }

        if (!course) {
          setFieldError('course', 'Please select your course.');
          hasErrors = true;
        } else {
          setFieldError('course', '');
        }

        if (academicYear.length < 2) {
          setFieldError('academicYear', 'Please specify your academic year (e.g., 2026–27 Final Year).');
          hasErrors = true;
        } else {
          setFieldError('academicYear', '');
        }

        if (!preferredPackage) {
          setFieldError('preferredPackage', 'Please select a package.');
          hasErrors = true;
        } else {
          setFieldError('preferredPackage', '');
        }

        if (!preferredDomain) {
          setFieldError('preferredDomain', 'Please select a project domain.');
          hasErrors = true;
        } else {
          setFieldError('preferredDomain', '');
        }

        if (hasErrors) {
          showBanner('error', 'Please review the highlighted fields', 'Complete all required student and project fields before submitting.');
          return;
        }

        submitBtn.disabled = true;
        const originalHtml = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span>Submitting Enquiry...</span>';

        try {
          const response = await fetch(window.HYREBIT_ACADEMIC_CONFIG.enquiryEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fullName,
              phone,
              email,
              collegeName,
              course,
              academicYear,
              preferredPackage,
              preferredDomain,
              message,
              website,
            }),
          });

          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.success) {
            showBanner(
              'error',
              'Enquiry could not be submitted',
              data.error || 'The enquiry server returned an error. Please try again or email support@hyrebit.com.'
            );
            return;
          }

          showBanner(
            'success',
            `Enquiry Submitted (${data.enquiryId})`,
            `Thank you, ${fullName}! We received your ${preferredPackage} enquiry${data.emailSent ? ` and sent a confirmation to ${email}` : ''}. Our technical team will contact you shortly.`
          );
          form.reset();
          if (packageSelect) packageSelect.value = preferredPackage;
          if (waPackageSelect) waPackageSelect.value = preferredPackage;
          updateWhatsAppStatusUI();
        } catch (_) {
          showBanner(
            'error',
            'Network or Server Unavailable',
            'Could not reach the HyreBit enquiry server right now. Please check your connection or email support@hyrebit.com.'
          );
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalHtml;
          if (typeof lucide !== 'undefined') lucide.createIcons();
        }
      });
    }

    // 6. Accessible FAQ Accordion
    const faqButtons = document.querySelectorAll('[data-faq-toggle]');
    faqButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const panelId = btn.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : null;
        const icon = btn.querySelector('[data-faq-icon]');
        const isExpanded = btn.getAttribute('aria-expanded') === 'true';

        btn.setAttribute('aria-expanded', String(!isExpanded));
        if (panel) panel.classList.toggle('hidden', isExpanded);
        if (icon) {
          icon.classList.toggle('rotate-180', !isExpanded);
        }
      });
    });
  });
})();
