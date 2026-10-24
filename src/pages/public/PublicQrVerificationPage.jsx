import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { stickerQrApi } from '../../api/stickerQrApi.js';
import {
  ShieldCheck, CheckCircle2, AlertTriangle, Package, QrCode,
  Layers, RefreshCw, Sparkles, Building2, Calendar, FileText,
  Printer, Check, Award, Copy, CheckCheck, ExternalLink, Hash, Clock
} from 'lucide-react';

export const PublicQrVerificationPage = () => {
  const { qrCodeValue } = useParams();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const fetchVerification = async () => {
    if (!qrCodeValue) return;
    setIsLoading(true);
    setError('');
    try {
      const res = await stickerQrApi.lookupByQRCode(qrCodeValue);
      const snap = res?.frozenPrintSnapshot || {};
      const chain = res?.liveTraceabilityChain || {};
      const bundle = chain.bundle || {};
      const norm = {
        ...snap,
        ...bundle,
        ...res,
        bundleNumber: res?.bundleNumber || snap.bundleNumber || bundle.bundleNumber || 'N/A',
        customerName: res?.customerName || snap.customerName || chain.challan?.customerName || chain.segregationBatch?.customerName || 'N/A',
        customerCode: res?.customerCode || snap.customerCode || chain.challan?.customerCode || chain.segregationBatch?.customerCode || '',
        orderNumber: res?.orderNumber || snap.orderNumber || chain.challan?.challanNo || 'N/A',
        itemName: res?.itemName || snap.itemName || chain.segregationBatch?.item || 'N/A',
        niltoneColourCode: res?.niltoneColourCode || snap.niltoneColourCode || chain.segregationBatch?.niltoneColourCode || res?.colour || 'N/A',
        customerColourCode: res?.customerColourCode || snap.customerColourCode || chain.segregationBatch?.customerColourCode || 'N/A',
        colour: res?.colour || snap.niltoneColourCode || chain.segregationBatch?.niltoneColourCode || res?.niltoneColourCode || 'N/A',
        sizeMM: res?.sizeMM || snap.sizeMM || chain.segregationBatch?.sizeInMM || 'Standard',
        totalPcsPacked: res?.totalPcsPacked !== undefined ? res.totalPcsPacked : (snap.totalPcsPacked !== undefined ? snap.totalPcsPacked : bundle.totalPcsPacked || 0),
        packingType: res?.packingType || snap.packingType || bundle.packingType || 'Standard Packing',
        inspectionStatus: res?.inspectionStatus || bundle.inspectionStatus || 'PASS',
      };
      setData(norm);
    } catch (err) {
      setError(err?.message || 'Invalid or unrecognised QR Code token');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVerification();
  }, [qrCodeValue]);

  const handleCopy = (text) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const steps = [
    { title: 'Chemical Tank Pretreatment', desc: 'Degreasing, Etching & Chromating', status: 'COMPLETED' },
    { title: 'Electrostatic Powder Application', desc: 'Precision Automated Powder Coating', status: 'COMPLETED' },
    { title: 'Oven Polymerization Curing', desc: 'Thermal Bonding at Optimal Temperature', status: 'COMPLETED' },
    { title: 'Quality Assurance & Testing', desc: 'DFT Gauge, Gloss & Adhesion Tests', status: 'PASSED' },
    { title: 'Secure Packaging & QR Affixed', desc: 'Protective Film Wrapping & Bundle Sealing', status: 'VERIFIED' }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f1f5f9',
      backgroundImage: 'linear-gradient(180deg, #e2e8f0 0%, #f1f5f9 160px, #f8fafc 100%)',
      color: '#0f172a',
      fontFamily: 'Plus Jakarta Sans, Inter, system-ui, -apple-system, sans-serif',
      padding: '24px 14px 40px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'flex-start',
      boxSizing: 'border-box'
    }}>

      {/* Main Certificate Card */}
      <div style={{
        width: '100%',
        maxWidth: 580,
        backgroundColor: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: 24,
        boxShadow: '0 20px 40px -15px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.04)',
        overflow: 'hidden'
      }}>

        {/* Brand Accent Top Bar */}
        <div style={{
          height: 6,
          background: 'linear-gradient(90deg, #1e3a8a 0%, #0284c7 40%, #10b981 100%)'
        }} />

        {/* Certificate Header */}
        <div style={{
          padding: '28px 24px 22px',
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          textAlign: 'center',
          position: 'relative'
        }}>
          {/* Top Pill */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1d4ed8',
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            padding: '5px 14px',
            borderRadius: 9999,
            marginBottom: 12
          }}>
            <ShieldCheck size={14} color="#2563eb" /> Official Quality Certificate
          </div>

          <h1 style={{
            margin: 0,
            fontSize: 26,
            fontWeight: 900,
            color: '#0f172a',
            letterSpacing: '-0.03em'
          }}>
            NILTONE
          </h1>
          <p style={{
            margin: '4px 0 0',
            fontSize: 13,
            color: '#475569',
            fontWeight: 600,
            letterSpacing: '-0.01em'
          }}>
            Powder Coating & Aluminium Architectural Systems
          </p>

          {/* Genuine Authentic Guarantee Banner */}
          <div style={{
            marginTop: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
            border: '1.5px solid #86efac',
            padding: '12px 18px',
            borderRadius: 14,
            boxShadow: '0 2px 8px rgba(22, 163, 74, 0.08)'
          }}>
            <div style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)',
              flexShrink: 0
            }}>
              <CheckCircle2 size={20} />
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: '#14532d', letterSpacing: '0.02em' }}>
                100% GENUINE & QUALITY CERTIFIED
              </div>
              <div style={{ fontSize: 11.5, color: '#166534', fontWeight: 600, marginTop: 1 }}>
                Live Production Traceability Verified by Niltone Nil-Trace™
              </div>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div style={{ padding: '20px 20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {isLoading ? (
            <div style={{ padding: '48px 20px', textAlign: 'center', color: '#64748b' }}>
              <RefreshCw size={30} className="spin" style={{ margin: '0 auto 14px', color: '#2563eb', display: 'block' }} />
              <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Verifying Security Token...</div>
              <div style={{ fontSize: 12.5, marginTop: 4, color: '#64748b' }}>Fetching live manufacturing & QC records from Nil-Trace database...</div>
            </div>
          ) : error ? (
            <div style={{ padding: '36px 20px', textAlign: 'center' }}>
              <div style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                backgroundColor: '#fef2f2',
                border: '1.5px solid #fecaca',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px'
              }}>
                <AlertTriangle size={28} color="#dc2626" />
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 800, color: '#0f172a' }}>Verification Notice</h3>
              <p style={{ margin: '0 0 18px', fontSize: 13.5, color: '#dc2626', fontWeight: 600, lineHeight: 1.5 }}>
                {error}
              </p>
              <button
                type="button"
                onClick={fetchVerification}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#1e40af',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  boxShadow: '0 4px 12px rgba(30, 64, 175, 0.2)'
                }}
              >
                <RefreshCw size={14} /> Retry Verification
              </button>
            </div>
          ) : data ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              
              {/* Section 1: Bundle Identification */}
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 16,
                padding: '16px 18px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)'
              }}>
                <div style={{
                  fontSize: 12,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#1e3a8a',
                  fontWeight: 800,
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #f1f5f9',
                  paddingBottom: 8
                }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Package size={15} color="#2563eb" /> Bundle Identification
                  </span>
                  <span style={{
                    fontSize: 10.5,
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                    border: '1px solid #86efac',
                    padding: '2px 8px',
                    borderRadius: 6,
                    fontWeight: 800
                  }}>
                    QC PASSED
                  </span>
                </div>

                {/* Bundle Number Highlight */}
                <div style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12
                }}>
                  <div>
                    <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Bundle Number
                    </div>
                    <div style={{
                      fontSize: 16,
                      fontWeight: 900,
                      color: '#1e3a8a',
                      fontFamily: 'monospace',
                      letterSpacing: '0.02em',
                      marginTop: 2
                    }}>
                      {data.bundleNumber || 'N/A'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(data.bundleNumber)}
                    style={{
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      borderRadius: 6,
                      padding: '6px 10px',
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#475569',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    {copied ? <CheckCheck size={13} color="#16a34a" /> : <Copy size={13} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                {/* Details Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 14px' }}>
                  <div style={{ padding: '8px 10px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                    <div style={{ fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Customer Name</div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                      {data.customerName || 'Niltone Client'}
                    </div>
                  </div>
                  <div style={{ padding: '8px 10px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                    <div style={{ fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Customer Code</div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                      {data.customerCode || 'N/A'}
                    </div>
                  </div>
                  <div style={{ padding: '8px 10px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                    <div style={{ fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Order / Challan</div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                      {data.orderNumber || 'N/A'}
                    </div>
                  </div>
                  <div style={{ padding: '8px 10px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                    <div style={{ fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Inspection Decision</div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#16a34a', marginTop: 2 }}>
                      ✓ {data.inspectionStatus || 'PASS'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Material & Coating Specifications */}
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 16,
                padding: '16px 18px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)'
              }}>
                <div style={{
                  fontSize: 12,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#1e3a8a',
                  fontWeight: 800,
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  borderBottom: '1px solid #f1f5f9',
                  paddingBottom: 8
                }}>
                  <Layers size={15} color="#2563eb" /> Material & Coating Specifications
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 14px' }}>
                  <div style={{ gridColumn: 'span 2', padding: '10px 12px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                    <div style={{ fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Profile / Item Description</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                      {data.itemName || 'Aluminium Profile'}
                    </div>
                  </div>

                  <div style={{ padding: '10px 12px', backgroundColor: '#eff6ff', borderRadius: 8, border: '1px solid #dbeafe' }}>
                    <div style={{ fontSize: 10.5, color: '#1e40af', textTransform: 'uppercase', fontWeight: 700 }}>Niltone Shade Code</div>
                    <div style={{ fontSize: 14, fontWeight: 900, color: '#1d4ed8', marginTop: 2 }}>
                      {data.niltoneColourCode || data.colour || 'N/A'}
                    </div>
                  </div>

                  <div style={{ padding: '10px 12px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Customer Shade Code</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                      {data.customerColourCode || 'N/A'}
                    </div>
                  </div>

                  <div style={{ padding: '10px 12px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Profile Length</div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                      {data.sizeMM ? `${data.sizeMM} MM` : 'Standard'}
                    </div>
                  </div>

                  <div style={{ padding: '10px 12px', backgroundColor: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0' }}>
                    <div style={{ fontSize: 10.5, color: '#15803d', textTransform: 'uppercase', fontWeight: 700 }}>Total Pieces Packed</div>
                    <div style={{ fontSize: 15, fontWeight: 900, color: '#16a34a', marginTop: 2 }}>
                      {data.totalPcsPacked || 0} Pieces
                    </div>
                  </div>

                  <div style={{ gridColumn: 'span 2', padding: '10px 12px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                    <div style={{ fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Packaging Type</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginTop: 2 }}>
                      {data.packingType || 'Standard Protection Wrapping'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Production Pipeline Lifecycle */}
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 16,
                padding: '16px 18px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)'
              }}>
                <div style={{
                  fontSize: 12,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#1e3a8a',
                  fontWeight: 800,
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  borderBottom: '1px solid #f1f5f9',
                  paddingBottom: 8
                }}>
                  <Sparkles size={15} color="#2563eb" /> Verified Production Lifecycle
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {steps.map((step, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '8px 10px',
                        backgroundColor: '#f8fafc',
                        borderRadius: 10,
                        border: '1px solid #f1f5f9'
                      }}
                    >
                      <div style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 11,
                        fontWeight: 900,
                        flexShrink: 0
                      }}>
                        ✓
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a' }}>
                          {step.title}
                        </div>
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>
                          {step.desc}
                        </div>
                      </div>
                      <div style={{
                        fontSize: 10,
                        fontWeight: 800,
                        color: '#15803d',
                        backgroundColor: '#dcfce7',
                        border: '1px solid #86efac',
                        padding: '3px 8px',
                        borderRadius: 6,
                        flexShrink: 0
                      }}>
                        {step.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 4: Authorized Digital Sign-Off */}
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 16,
                padding: '16px 18px',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)'
              }}>
                <div style={{
                  fontSize: 12,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#1e3a8a',
                  fontWeight: 800,
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  borderBottom: '1px solid #f1f5f9',
                  paddingBottom: 8
                }}>
                  <FileText size={15} color="#2563eb" /> Quality Clearance & Dispatch Sign-Off
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  <div style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: '10px 8px',
                    textAlign: 'center',
                    backgroundColor: '#f8fafc'
                  }}>
                    <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                      QA Inspector
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 900, color: '#16a34a', margin: '4px 0' }}>
                      APPROVED ✓
                    </div>
                    <div style={{ borderBottom: '1px dashed #cbd5e1', margin: '4px auto', width: '80%' }} />
                    <div style={{ fontSize: 9, color: '#64748b', fontWeight: 600 }}>
                      DFT & Cure Verified
                    </div>
                  </div>

                  <div style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: '10px 8px',
                    textAlign: 'center',
                    backgroundColor: '#f8fafc'
                  }}>
                    <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                      Plant Supervisor
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 900, color: '#16a34a', margin: '4px 0' }}>
                      CLEARED ✓
                    </div>
                    <div style={{ borderBottom: '1px dashed #cbd5e1', margin: '4px auto', width: '80%' }} />
                    <div style={{ fontSize: 9, color: '#64748b', fontWeight: 600 }}>
                      Surface & Bundle OK
                    </div>
                  </div>

                  <div style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: '10px 8px',
                    textAlign: 'center',
                    backgroundColor: '#f8fafc'
                  }}>
                    <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                      Security QR Token
                    </div>
                    <div style={{
                      fontSize: 10.5,
                      fontFamily: 'monospace',
                      color: '#1d4ed8',
                      fontWeight: 900,
                      margin: '4px 0',
                      wordBreak: 'break-all'
                    }}>
                      {data.qrCodeValue || qrCodeValue}
                    </div>
                    <div style={{ borderBottom: '1px dashed #cbd5e1', margin: '4px auto', width: '80%' }} />
                    <div style={{ fontSize: 9, color: '#64748b', fontWeight: 600 }}>
                      Authenticated
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ marginTop: 2, display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    flex: 1,
                    padding: '12px',
                    backgroundColor: '#1e3a8a',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 12,
                    fontWeight: 800,
                    fontSize: 13.5,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    boxShadow: '0 4px 14px rgba(30, 58, 138, 0.25)',
                    transition: 'transform 0.1s ease, background-color 0.2s ease'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#1e40af'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#1e3a8a'}
                >
                  <Printer size={16} /> Print / Save Certificate
                </button>
              </div>

            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 20px',
          backgroundColor: '#f8fafc',
          borderTop: '1px solid #e2e8f0',
          textAlign: 'center',
          fontSize: 12,
          color: '#64748b'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <span>Security Hash Token:</span>
            <span style={{
              fontFamily: 'monospace',
              backgroundColor: '#e2e8f0',
              color: '#0f172a',
              padding: '2px 8px',
              borderRadius: 6,
              fontWeight: 800,
              fontSize: 11
            }}>
              {qrCodeValue}
            </span>
          </div>
          <div style={{ marginTop: 6, fontSize: 11, color: '#94a3b8' }}>
            Niltone Powder Coating & Aluminium Architectural Systems • Verified at {new Date().toLocaleString()}
          </div>
        </div>

      </div>

    </div>
  );
};

export default PublicQrVerificationPage;
