/**
 * Swagger OpenAPI 3.0 Documentation Module for CRM Lead Management & Sales Module
 * Covers:
 * - Lead creation, company (Gitone/Niltone), source tracking, priority, closing date
 * - Lead pipeline stages, stage history, and stage update
 * - Customer communication history (call, meeting, WhatsApp, email)
 * - GPS-tracked follow-ups, date/stage views, call recording uploads, reminder trigger
 * - Document and image attachments upload/delete
 * - Sales target setting and performance analytics
 * - Daily activity reporting (DSR)
 * - Quotation and order conversion tracking
 */

const crmTags = [
  {
    name: "CRM - Leads & Customers",
    description: "Comprehensive Lead pipeline, priority, sources, attachments, and customer conversion"
  },
  {
    name: "CRM - Follow-ups",
    description: "GPS-tracked date-wise & stage-wise follow-up logs, call recordings, WhatsApp/meeting logs, and automated reminders"
  },
  {
    name: "CRM - Sales Targets & Performance",
    description: "Sales representative target configuration (Revenue, Leads, Orders, Quotes) and achievement analytics"
  },
  {
    name: "CRM - Reports",
    description: "Comprehensive analytical reports for Leads, Sales, Daily Activity (DSR), Quotations, Orders, and Service"
  },
  {
    name: "CRM - Orders",
    description: "CRM Sales Order pipeline conversion from Quotation, order confirmation, production tracking, update and deletion"
  },
  {
    name: "CRM - Communications",
    description: "Omni-channel client interaction logs across Calls, WhatsApp, Formal Emails, and Meetings with search, metrics, and follow-up synchronization"
  }
];

const crmSchemas = {
  LeadCustomer: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8d9" },
      customerId: { type: "string", example: "CUST-00142" },
      companyName: { type: "string", example: "Apex Precision Engineering Ltd", description: "Customer / Client Company Name" },
      priority: {
        type: "string",
        enum: ["Hot", "Warm", "Cold", "High", "Medium", "Low"],
        example: "Hot",
        description: "Lead priority level"
      },
      expectedClosingDate: {
        type: "string",
        format: "date-time",
        example: "2026-10-15T00:00:00.000Z",
        description: "Expected closing date for the deal"
      },
      contactPersons: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string", example: "Rajesh Sharma" },
            designation: { type: "string", example: "Procurement Manager" },
            mobile: { type: "string", example: "9876543210" },
            email: { type: "string", example: "rajesh@apexengineering.com" },
            isPrimary: { type: "boolean", example: true }
          }
        }
      },
      mobile: { type: "string", example: "9876543210" },
      email: { type: "string", example: "contact@apexengineering.com" },
      country: { type: "string", example: "India" },
      city: { type: "string", example: "Ahmedabad" },
      area: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8e1" },
      areaName: { type: "string", example: "Vatva GIDC" },
      productRequirement: { type: "string", example: "50,000 units zinc-flake coated fasteners" },
      source: {
        type: "string",
        enum: ["Website", "Referral", "Cold Call", "Exhibition", "LinkedIn", "WhatsApp", "Direct Visit", "Other"],
        example: "Exhibition"
      },
      sourceDetails: { type: "string", example: "Engimach Expo 2026 Hall 4 Stall B-12" },
      owner: {
        type: "object",
        properties: {
          _id: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8f0" },
          name: { type: "string", example: "Rohan Patel" },
          email: { type: "string", example: "rohan.patel@niltone.com" }
        }
      },
      jointOwner: {
        type: "object",
        properties: {
          _id: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8f1" },
          name: { type: "string", example: "Vikram Mehta" }
        }
      },
      jointRemarks: { type: "string", example: "Joint handling for technical plant qualification" },
      stage: {
        type: "string",
        enum: [
          "New Lead",
          "Qualified",
          "Interested",
          "Need Sample",
          "Need Quotation",
          "Further Follow-up",
          "Quotation",
          "Joint Lead",
          "Order / Place Order",
          "Order Confirmed",
          "Payment",
          "Customer Service",
          "Not Qualified",
          "Not Interested",
          "Quotation Rejected / Lost"
        ],
        example: "Qualified"
      },
      statusHistory: {
        type: "array",
        items: {
          type: "object",
          properties: {
            stage: { type: "string", example: "Qualified" },
            changedBy: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8f0" },
            timestamp: { type: "string", format: "date-time" },
            remark: { type: "string", example: "Customer requirements validated by phone" },
            followUpId: { type: "string" }
          }
        }
      },
      attachments: {
        type: "array",
        items: {
          $ref: "#/components/schemas/LeadAttachment"
        }
      },
      isConverted: { type: "boolean", example: false },
      convertedCustomerId: { type: "string", example: null },
      createdAt: { type: "string", format: "date-time" },
      updatedAt: { type: "string", format: "date-time" }
    }
  },

  LeadAttachment: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8aa" },
      name: { type: "string", example: "drawing_specifications.pdf" },
      url: { type: "string", example: "/uploads/crm-lead-attachments/drawing_specifications.pdf" },
      fileType: { type: "string", example: "application/pdf" },
      fileSize: { type: "number", example: 1048576 },
      uploadedBy: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8f0" },
      uploadedAt: { type: "string", format: "date-time" }
    }
  },

  LeadCreateRequest: {
    type: "object",
    required: ["companyName", "mobile", "city", "productRequirement"],
    properties: {
      companyName: { type: "string", example: "Apex Precision Engineering Ltd" },
      priority: {
        type: "string",
        enum: ["Hot", "Warm", "Cold", "High", "Medium", "Low"],
        default: "Medium"
      },
      expectedClosingDate: {
        type: "string",
        format: "date",
        example: "2026-10-30"
      },
      contactPersons: {
        type: "array",
        items: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string", example: "Rajesh Sharma" },
            designation: { type: "string", example: "Procurement Manager" },
            mobile: { type: "string", example: "9876543210" },
            email: { type: "string", example: "rajesh@apexengineering.com" },
            isPrimary: { type: "boolean", example: true }
          }
        }
      },
      mobile: { type: "string", example: "9876543210" },
      email: { type: "string", example: "contact@apexengineering.com" },
      country: { type: "string", default: "India" },
      city: { type: "string", example: "Ahmedabad" },
      area: { type: "string", description: "Area ObjectId or Area name", example: "Vatva GIDC" },
      productRequirement: { type: "string", example: "50,000 units zinc-flake coated fasteners" },
      source: {
        type: "string",
        enum: ["Website", "Referral", "Cold Call", "Exhibition", "LinkedIn", "WhatsApp", "Direct Visit", "Other"],
        default: "Website"
      },
      sourceDetails: { type: "string", example: "Referred by ABC Industrial Supplies" },
      owner: { type: "string", description: "Assigned User ObjectId (defaults to logged in user)" },
      jointOwner: { type: "string", description: "Optional Joint Owner User ObjectId" },
      jointRemarks: { type: "string", example: "Joint sales collaboration" }
    }
  },

  LeadUpdateRequest: {
    type: "object",
    properties: {
      companyName: { type: "string", example: "Apex Precision Engineering Ltd" },
      priority: { type: "string", enum: ["Hot", "Warm", "Cold", "High", "Medium", "Low"] },
      expectedClosingDate: { type: "string", format: "date", example: "2026-11-15" },
      contactPersons: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            designation: { type: "string" },
            mobile: { type: "string" },
            email: { type: "string" },
            isPrimary: { type: "boolean" }
          }
        }
      },
      mobile: { type: "string", example: "9876543210" },
      email: { type: "string", example: "contact@apexengineering.com" },
      city: { type: "string", example: "Ahmedabad" },
      area: { type: "string" },
      productRequirement: { type: "string" },
      source: { type: "string", enum: ["Website", "Referral", "Cold Call", "Exhibition", "LinkedIn", "WhatsApp", "Direct Visit", "Other"] },
      sourceDetails: { type: "string" },
      owner: { type: "string" },
      jointOwner: { type: "string" },
      jointRemarks: { type: "string" }
    }
  },

  LeadAssignRequest: {
    type: "object",
    properties: {
      owner: { type: "string", description: "Primary owner User ObjectId", example: "6699a8b1c2d3e4f5a6b7c8f0" },
      jointOwner: { type: "string", description: "Joint owner User ObjectId or null", example: "6699a8b1c2d3e4f5a6b7c8f1" },
      jointRemarks: { type: "string", example: "Co-assigned for plant technical audit" },
      area: { type: "string", description: "Area ObjectId" }
    }
  },

  LeadStatusUpdateRequest: {
    type: "object",
    required: ["stage", "remark"],
    properties: {
      stage: {
        type: "string",
        enum: [
          "New Lead",
          "Qualified",
          "Interested",
          "Need Sample",
          "Need Quotation",
          "Further Follow-up",
          "Quotation",
          "Joint Lead",
          "Order / Place Order",
          "Order Confirmed",
          "Payment",
          "Customer Service",
          "Not Qualified",
          "Not Interested",
          "Quotation Rejected / Lost"
        ],
        example: "Order Confirmed"
      },
      remark: { type: "string", example: "Client approved quotation QT-0045 and issued PO #PO-8891" },
      follow_up_type: {
        type: "string",
        enum: ["Call", "SMS", "WhatsApp", "Personal Meeting", "Online Meeting", "LinkedIn", "Email", "Other"],
        default: "Call"
      },
      next_follow_up_date: { type: "string", format: "date-time" },
      latitude: { type: "number", example: 23.0225 },
      longitude: { type: "number", example: 72.5714 }
    }
  },

  LeadConversionStatusResponse: {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      lead: {
        type: "object",
        properties: {
          id: { type: "string" },
          companyName: { type: "string" },
          stage: { type: "string" },
          isConverted: { type: "boolean" },
          convertedCustomerId: { type: "string" }
        }
      },
      customer: { type: "object", description: "Converted Customer master record if already converted" },
      quotations: {
        type: "array",
        items: {
          type: "object",
          properties: {
            _id: { type: "string" },
            quotationNumber: { type: "string", example: "QT-0045" },
            grandTotal: { type: "number", example: 125000 },
            status: { type: "string", example: "Approved" }
          }
        }
      },
      salesOrders: {
        type: "array",
        items: {
          type: "object",
          properties: {
            _id: { type: "string" },
            orderNumber: { type: "string", example: "SO-0021" },
            totalAmount: { type: "number", example: 125000 },
            status: { type: "string", example: "Confirmed" }
          }
        }
      }
    }
  },

  FollowUp: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8fa" },
      customer_id: { type: "string", description: "LeadCustomer ObjectId", example: "6699a8b1c2d3e4f5a6b7c8d9" },
      stage_at_followup: { type: "string", example: "Need Quotation" },
      follow_up_type: {
        type: "string",
        enum: ["Call", "SMS", "WhatsApp", "Personal Meeting", "Online Meeting", "LinkedIn", "Email", "Other"],
        example: "Call"
      },
      remarks: { type: "string", example: "Spoke with Mr. Rajesh. Requested revised quote with 5% volume discount." },
      outcome: { type: "string", example: "Follow-up scheduled for price agreement" },
      next_follow_up_date: { type: "string", format: "date-time", example: "2026-09-25T11:00:00.000Z" },
      attachment: { type: "string", example: "/uploads/crm-audio-recordings/call_rec_20260922.mp3" },
      latitude: { type: "number", example: 23.0225 },
      longitude: { type: "number", example: 72.5714 },
      offline_captured: { type: "boolean", example: false },
      created_by: {
        type: "object",
        properties: {
          _id: { type: "string" },
          name: { type: "string", example: "Rohan Patel" }
        }
      },
      createdAt: { type: "string", format: "date-time" }
    }
  },

  CreateFollowUpRequest: {
    type: "object",
    required: ["customer_id", "follow_up_type", "latitude", "longitude"],
    properties: {
      customer_id: { type: "string", description: "LeadCustomer ObjectId", example: "6699a8b1c2d3e4f5a6b7c8d9" },
      stage_at_followup: { type: "string", example: "Qualified" },
      follow_up_type: {
        type: "string",
        enum: ["Call", "SMS", "WhatsApp", "Personal Meeting", "Online Meeting", "LinkedIn", "Email", "Other"],
        example: "WhatsApp"
      },
      remarks: { type: "string", example: "Shared product technical catalogue on WhatsApp" },
      outcome: { type: "string", example: "Customer reviewing technical specifications" },
      next_follow_up_date: { type: "string", format: "date-time", example: "2026-09-24T15:00:00.000Z" },
      attachment: { type: "string", description: "URL of uploaded audio/document attachment" },
      latitude: { type: "number", example: 23.0225 },
      longitude: { type: "number", example: 72.5714 },
      offline_captured: { type: "boolean", default: false }
    }
  },

  SalesTarget: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8fb" },
      key: { type: "string", example: "CRM_SALES_TARGET_6699a8b1c2d3e4f5a6b7c8fb" },
      user: {
        type: "object",
        properties: {
          _id: { type: "string" },
          name: { type: "string", example: "Rohan Patel" },
          email: { type: "string", example: "rohan.patel@niltone.com" }
        }
      },
      company: { type: "string", enum: ["Niltone", "Gitone", "All"], example: "Niltone" },
      periodType: { type: "string", enum: ["Monthly", "Quarterly", "Yearly"], example: "Monthly" },
      period: { type: "string", example: "2026-09" },
      startDate: { type: "string", format: "date-time", example: "2026-09-01T00:00:00.000Z" },
      endDate: { type: "string", format: "date-time", example: "2026-09-30T23:59:59.999Z" },
      targetRevenue: { type: "number", example: 2500000 },
      targetLeads: { type: "number", example: 40 },
      targetOrders: { type: "number", example: 12 },
      targetQuotations: { type: "number", example: 25 },
      notes: { type: "string", example: "Q3 festive season sales expansion" },
      status: { type: "string", enum: ["Active", "Completed", "Cancelled"], example: "Active" }
    }
  },

  SalesTargetCreateRequest: {
    type: "object",
    required: ["user", "period", "startDate", "endDate"],
    properties: {
      user: { type: "string", description: "Sales representative User ObjectId", example: "6699a8b1c2d3e4f5a6b7c8f0" },
      company: { type: "string", enum: ["Niltone", "Gitone", "All"], default: "Niltone" },
      periodType: { type: "string", enum: ["Monthly", "Quarterly", "Yearly"], default: "Monthly" },
      period: { type: "string", example: "2026-09" },
      startDate: { type: "string", format: "date", example: "2026-09-01" },
      endDate: { type: "string", format: "date", example: "2026-09-30" },
      targetRevenue: { type: "number", example: 2500000 },
      targetLeads: { type: "number", example: 40 },
      targetOrders: { type: "number", example: 12 },
      targetQuotations: { type: "number", example: 25 },
      notes: { type: "string", example: "Target assigned for September 2026" }
    }
  },

  SalesPerformanceResponse: {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      data: {
        type: "object",
        properties: {
          period: { type: "string", example: "2026-09" },
          periodType: { type: "string", example: "Monthly" },
          company: { type: "string", example: "All" },
          summary: {
            type: "object",
            properties: {
              totalTargetRevenue: { type: "number", example: 5000000 },
              totalActualRevenue: { type: "number", example: 4200000 },
              revenueAchievementPercent: { type: "number", example: 84.0 },
              totalTargetLeads: { type: "number", example: 100 },
              totalActualLeads: { type: "number", example: 92 },
              leadsAchievementPercent: { type: "number", example: 92.0 },
              totalTargetOrders: { type: "number", example: 25 },
              totalActualOrders: { type: "number", example: 22 },
              ordersAchievementPercent: { type: "number", example: 88.0 },
              totalTargetQuotations: { type: "number", example: 60 },
              totalActualQuotations: { type: "number", example: 54 },
              quotationsAchievementPercent: { type: "number", example: 90.0 }
            }
          },
          targets: {
            type: "array",
            items: {
              type: "object",
              properties: {
                targetId: { type: "string" },
                user: {
                  type: "object",
                  properties: {
                    _id: { type: "string" },
                    name: { type: "string" },
                    email: { type: "string" }
                  }
                },
                company: { type: "string" },
                targetRevenue: { type: "number" },
                actualRevenue: { type: "number" },
                revenueAchievementPercent: { type: "number" },
                targetLeads: { type: "number" },
                actualLeads: { type: "number" },
                leadsAchievementPercent: { type: "number" },
                targetOrders: { type: "number" },
                actualOrders: { type: "number" },
                ordersAchievementPercent: { type: "number" },
                targetQuotations: { type: "number" },
                actualQuotations: { type: "number" },
                quotationsAchievementPercent: { type: "number" }
              }
            }
          }
        }
      }
    }
  },

  DailyActivityReportResponse: {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      data: {
        type: "object",
        properties: {
          period: {
            type: "object",
            properties: {
              startDate: { type: "string", format: "date" },
              endDate: { type: "string", format: "date" }
            }
          },
          summary: {
            type: "object",
            properties: {
              totalFollowUps: { type: "number", example: 28 },
              calls: { type: "number", example: 14 },
              personalMeetings: { type: "number", example: 4 },
              onlineMeetings: { type: "number", example: 2 },
              whatsApp: { type: "number", example: 6 },
              emails: { type: "number", example: 2 },
              newLeadsCreated: { type: "number", example: 5 },
              quotationsCreated: { type: "number", example: 3 },
              quotationsValue: { type: "number", example: 350000 },
              ordersWon: { type: "number", example: 2 },
              ordersValue: { type: "number", example: 280000 }
            }
          },
          userBreakdown: {
            type: "array",
            items: {
              type: "object",
              properties: {
                userId: { type: "string" },
                userName: { type: "string", example: "Rohan Patel" },
                userEmail: { type: "string", example: "rohan.patel@niltone.com" },
                totalFollowUps: { type: "number", example: 12 },
                calls: { type: "number", example: 7 },
                personalMeetings: { type: "number", example: 2 },
                onlineMeetings: { type: "number", example: 1 },
                whatsApp: { type: "number", example: 2 },
                emails: { type: "number", example: 0 },
                newLeadsCreated: { type: "number", example: 2 },
                quotationsCreated: { type: "number", example: 1 },
                quotationsValue: { type: "number", example: 120000 },
                ordersWon: { type: "number", example: 1 },
                ordersValue: { type: "number", example: 120000 }
              }
            }
          }
        }
      }
    }
  },
  CommunicationLog: {
    type: "object",
    properties: {
      id: { type: "string", example: "6ab76ea6c83da022dad25293" },
      leadId: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8d9" },
      company: { type: "string", example: "Apex Precision Engineering Ltd" },
      contactPerson: { type: "string", example: "Manish Trivedi" },
      phone: { type: "string", example: "+91 98251 44520" },
      email: { type: "string", example: "m.trivedi@apexprecision.in" },
      channel: {
        type: "string",
        enum: ["Call", "WhatsApp", "Email", "Meeting", "Video Call", "SMS", "LinkedIn", "Other"],
        example: "Call"
      },
      direction: {
        type: "string",
        enum: ["Outbound", "Inbound"],
        example: "Outbound"
      },
      status: {
        type: "string",
        enum: ["Connected", "Meeting Concluded", "Sent / Delivered", "Left Message", "Busy / No Answer", "Follow-up Requested", "Other"],
        example: "Connected"
      },
      subject: { type: "string", example: "Quarterly review of automated powder coating lines" },
      content: { type: "string", example: "Confirmed delivery acceptance of sample batch. Client expressed satisfaction." },
      loggedBy: { type: "string", example: "Amit Patel" },
      timestamp: { type: "string", example: "2026-09-24 14:30" },
      nextFollowupScheduled: { type: "boolean", example: true },
      nextFollowupDate: { type: "string", format: "date", example: "2026-10-02" },
      nextFollowupNote: { type: "string", example: "Follow-up to finalize bulk order PO" }
    }
  },
  CommunicationCreateRequest: {
    type: "object",
    required: ["company", "subject", "content"],
    properties: {
      lead_id: { type: "string", description: "Optional LeadCustomer MongoDB ObjectId", example: "6699a8b1c2d3e4f5a6b7c8d9" },
      leadId: { type: "string", description: "Optional Customer ID or Lead code", example: "CUST-00142" },
      company: { type: "string", example: "Apex Precision Engineering Ltd" },
      contactPerson: { type: "string", example: "Manish Trivedi" },
      phone: { type: "string", example: "+91 98251 44520" },
      email: { type: "string", example: "m.trivedi@apexprecision.in" },
      channel: {
        type: "string",
        enum: ["Call", "WhatsApp", "Email", "Meeting", "Video Call", "SMS", "LinkedIn", "Other"],
        default: "Call",
        example: "Call"
      },
      direction: {
        type: "string",
        enum: ["Outbound", "Inbound"],
        default: "Outbound",
        example: "Outbound"
      },
      status: {
        type: "string",
        enum: ["Connected", "Meeting Concluded", "Sent / Delivered", "Left Message", "Busy / No Answer", "Follow-up Requested", "Other"],
        default: "Connected",
        example: "Connected"
      },
      subject: { type: "string", example: "Quarterly review of automated powder coating lines" },
      content: { type: "string", example: "Detailed discussion minutes and client feedback..." },
      timestamp: { type: "string", format: "date-time", example: "2026-09-26T14:30:00.000Z" },
      nextFollowupScheduled: { type: "boolean", default: false, example: true },
      nextFollowupDate: { type: "string", format: "date", example: "2026-10-02" },
      nextFollowupNote: { type: "string", example: "Follow-up to finalize bulk order PO" }
    }
  },

  CrmOrder: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6699b0c2d3e4f5a6b7c8d9e0" },
      order_number: { type: "string", example: "ORD-2026-0001" },
      customer_id: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8d9" },
      customer_name: { type: "string", example: "Apex Windows & Facades" },
      converted_from_quotation_id: { type: "string", example: "6699b0c2d3e4f5a6b7c8d9d5" },
      products: {
        type: "array",
        items: {
          type: "object",
          properties: {
            product: { type: "string", example: "Aluminium Section Coating" },
            description: { type: "string", example: "Architectural grade aluminium coating" },
            customerColourCode: { type: "string", example: "NIC.1004" },
            niltoneColourCode: { type: "string", example: "NILTON4" },
            sizeMm: { type: "string", example: "3600" },
            uom: { type: "string", example: "PCS" },
            quantity: { type: "number", example: 100 },
            rate: { type: "number", example: 150 },
            amount: { type: "number", example: 15000 }
          }
        }
      },
      amount: { type: "number", example: 15000 },
      expected_delivery_date: { type: "string", format: "date", example: "2026-10-15" },
      payment_terms: { type: "string", example: "50% advance, 50% on dispatch" },
      status: {
        type: "string",
        enum: ["Draft", "Confirmed", "In Production", "Ready for Dispatch", "Dispatched", "Delivered", "Cancelled", "DRAFT", "CONFIRMED"],
        example: "Confirmed"
      },
      production_status: {
        type: "string",
        enum: ["Pending", "In Progress", "Completed", "On Hold"],
        example: "Pending"
      },
      isSpecsConfirmed: { type: "boolean", example: true },
      technicalParams: { type: "object" },
      qcParams: { type: "object" },
      createdAt: { type: "string", format: "date-time" },
      updatedAt: { type: "string", format: "date-time" }
    }
  }
};

const crmPaths = {
  // -------------------------------------------------------------
  // LEADS ENDPOINTS
  // -------------------------------------------------------------
  "/api/crm/leads": {
    get: {
      tags: ["CRM - Leads & Customers"],
      summary: "Get all CRM Leads with rich multi-parameter filters",
      description: "Retrieve leads list supporting search, priority, source, stage, expected closing date range, and role scoping.",
      parameters: [
        { name: "priority", in: "query", schema: { type: "string", enum: ["Hot", "Warm", "Cold", "High", "Medium", "Low"] }, description: "Filter by lead priority" },
        { name: "source", in: "query", schema: { type: "string", enum: ["Website", "Referral", "Cold Call", "Exhibition", "LinkedIn", "WhatsApp", "Direct Visit", "Other"] }, description: "Filter by lead acquisition source" },
        { name: "stage", in: "query", schema: { type: "string" }, description: "Filter by lead pipeline stage (e.g. 'New Lead', 'Qualified', 'Order Confirmed')" },
        { name: "search", in: "query", schema: { type: "string" }, description: "Text search across company name, mobile, contact persons, city, and product requirement" },
        { name: "owner", in: "query", schema: { type: "string" }, description: "Filter by assigned sales representative User ObjectId" },
        { name: "area", in: "query", schema: { type: "string" }, description: "Filter by Area territory ObjectId" },
        { name: "city", in: "query", schema: { type: "string" }, description: "Filter by city" },
        { name: "expectedClosingDateFrom", in: "query", schema: { type: "string", format: "date" }, description: "Filter leads with expected closing date on or after YYYY-MM-DD" },
        { name: "expectedClosingDateTo", in: "query", schema: { type: "string", format: "date" }, description: "Filter leads with expected closing date on or before YYYY-MM-DD" },
        { name: "page", in: "query", schema: { type: "integer", default: 1 }, description: "Page number" },
        { name: "limit", in: "query", schema: { type: "integer", default: 20 }, description: "Items per page" }
      ],
      responses: {
        200: {
          description: "List of CRM leads with pagination and analytics",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  total: { type: "integer", example: 42 },
                  page: { type: "integer", example: 1 },
                  pages: { type: "integer", example: 3 },
                  leads: {
                    type: "array",
                    items: { $ref: "#/components/schemas/LeadCustomer" }
                  }
                }
              }
            }
          }
        }
      }
    },
    post: {
      tags: ["CRM - Leads & Customers"],
      summary: "Create a new Lead with Source, Priority & Closing Date",
      description: "Creates a lead record with priority, expected closing date, source tracking, and triggers territory-based assignment.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/LeadCreateRequest" }
          }
        }
      },
      responses: {
        201: {
          description: "Lead created successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Lead created successfully" },
                  lead: { $ref: "#/components/schemas/LeadCustomer" }
                }
              }
            }
          }
        },
        400: { description: "Validation error (missing required fields)" }
      }
    }
  },

  "/api/crm/leads/{id}": {
    get: {
      tags: ["CRM - Leads & Customers"],
      summary: "Get single Lead details by ID",
      description: "Returns detailed lead profile including owner, contact persons, priority, expected closing date, attachments, and status history.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Lead MongoDB ObjectId or customerId (CUST-xxx)" }
      ],
      responses: {
        200: {
          description: "Lead retrieved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  lead: { $ref: "#/components/schemas/LeadCustomer" }
                }
              }
            }
          }
        },
        404: { description: "Lead not found" }
      }
    },
    put: {
      tags: ["CRM - Leads & Customers"],
      summary: "Update Lead details",
      description: "Update company name, priority, expected closing date, contact persons, source details, or product requirements.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Lead MongoDB ObjectId" }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/LeadUpdateRequest" }
          }
        }
      },
      responses: {
        200: {
          description: "Lead updated successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Lead updated successfully" },
                  lead: { $ref: "#/components/schemas/LeadCustomer" }
                }
              }
            }
          }
        },
        404: { description: "Lead not found" }
      }
    },
    delete: {
      tags: ["CRM - Leads & Customers"],
      summary: "Delete Lead record",
      description: "Deletes the lead. Prevents accidental deletion if active quotations or orders exist unless ?force=true is passed.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Lead ObjectId" },
        { name: "force", in: "query", schema: { type: "boolean", default: false }, description: "Force delete even if linked quotes or orders exist" }
      ],
      responses: {
        200: { description: "Lead deleted successfully" },
        400: { description: "Cannot delete lead with linked orders without force=true" },
        404: { description: "Lead not found" }
      }
    }
  },

  "/api/crm/leads/{id}/assign": {
    put: {
      tags: ["CRM - Leads & Customers"],
      summary: "Assign Lead Owner, Joint Owner & Territory",
      description: "Assign primary sales owner, secondary joint owner, and joint collaboration remarks.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Lead ObjectId" }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/LeadAssignRequest" }
          }
        }
      },
      responses: {
        200: { description: "Lead assigned successfully" },
        404: { description: "Lead not found" }
      }
    }
  },

  "/api/crm/leads/{id}/status": {
    patch: {
      tags: ["CRM - Leads & Customers"],
      summary: "Update Lead Pipeline Stage (Requires Mandatory Remark & creates Follow-Up)",
      description: "Transitions the lead stage (e.g. from New Lead to Qualified, Need Quotation, Order Confirmed) and automatically records the audit remark into status history and follow-up timeline.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Lead ObjectId" }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/LeadStatusUpdateRequest" }
          }
        }
      },
      responses: {
        200: { description: "Stage updated and follow-up recorded successfully" },
        400: { description: "Validation error (stage or remark missing)" },
        404: { description: "Lead not found" }
      }
    }
  },

  "/api/crm/leads/{id}/attachments": {
    post: {
      tags: ["CRM - Leads & Customers"],
      summary: "Upload Document or Image Attachment to Lead",
      description: "Upload specifications, drawings, visiting cards, site photos, or tender documents (supports PDF, PNG, JPG, DOCX). Stored on Cloudinary or local upload storage.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Lead ObjectId" }
      ],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["attachment"],
              properties: {
                attachment: {
                  type: "string",
                  format: "binary",
                  description: "File to upload (document, image, pdf, site photo)"
                },
                name: {
                  type: "string",
                  description: "Optional custom name for the attachment",
                  example: "Site Inspection Photos.pdf"
                }
              }
            }
          }
        }
      },
      responses: {
        201: {
          description: "Attachment uploaded and linked to lead",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Attachment uploaded successfully" },
                  attachment: { $ref: "#/components/schemas/LeadAttachment" }
                }
              }
            }
          }
        },
        400: { description: "No file provided" },
        404: { description: "Lead not found" }
      }
    }
  },

  "/api/crm/leads/{id}/attachments/{attachmentId}": {
    delete: {
      tags: ["CRM - Leads & Customers"],
      summary: "Delete an Attachment from Lead",
      description: "Removes an uploaded document or image attachment from the lead record.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Lead ObjectId" },
        { name: "attachmentId", in: "path", required: true, schema: { type: "string" }, description: "Attachment ObjectId" }
      ],
      responses: {
        200: { description: "Attachment deleted successfully" },
        404: { description: "Lead or attachment not found" }
      }
    }
  },

  "/api/crm/leads/{id}/history": {
    get: {
      tags: ["CRM - Leads & Customers"],
      summary: "Get Customer Communication & Activity History Timeline",
      description: "Chronological timeline of all communications: calls, personal meetings, online meetings, WhatsApp messages, emails, stage transitions, quotation creations, and order wins.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Lead ObjectId" }
      ],
      responses: {
        200: {
          description: "Chronological activity timeline returned",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  history: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        _id: { type: "string" },
                        eventType: { type: "string", example: "Follow-up (Call)" },
                        description: { type: "string", example: "Spoke with client regarding technical drawing submission" },
                        performedBy: { type: "object" },
                        timestamp: { type: "string", format: "date-time" },
                        details: { type: "object" }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        404: { description: "Lead not found" }
      }
    }
  },

  "/api/crm/leads/{leadId}/conversion-status": {
    get: {
      tags: ["CRM - Leads & Customers"],
      summary: "Get Lead Quotation & Order Conversion Status",
      description: "Tracks lifecycle conversion linkages: shows whether the lead was converted to Customer Master, lists linked quotations, and lists confirmed sales orders.",
      parameters: [
        { name: "leadId", in: "path", required: true, schema: { type: "string" }, description: "Lead ObjectId" }
      ],
      responses: {
        200: {
          description: "Conversion linkages returned",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LeadConversionStatusResponse" }
            }
          }
        },
        404: { description: "Lead not found" }
      }
    }
  },

  "/api/crm/leads/{id}/convert": {
    post: {
      tags: ["CRM - Leads & Customers"],
      summary: "Convert Lead directly into Customer Master",
      description: "Transforms a qualified lead into an official Customer Master record with unique customer code (C-xxx), maintaining bidirectional linkages.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Lead ObjectId" }
      ],
      responses: {
        201: { description: "Lead converted to Customer successfully" },
        400: { description: "Lead already converted" },
        404: { description: "Lead not found" }
      }
    }
  },

  // -------------------------------------------------------------
  // FOLLOW-UPS ENDPOINTS
  // -------------------------------------------------------------
  "/api/crm/followups": {
    get: {
      tags: ["CRM - Follow-ups"],
      summary: "Get Follow-ups with rich filtering",
      description: "Filter follow-up activities by customer_id, follow_up_type (Call, Meeting, WhatsApp, Email), view (date / stage), and date range.",
      parameters: [
        { name: "customer_id", in: "query", schema: { type: "string" }, description: "Filter by LeadCustomer ObjectId" },
        { name: "follow_up_type", in: "query", schema: { type: "string", enum: ["Call", "SMS", "WhatsApp", "Personal Meeting", "Online Meeting", "LinkedIn", "Email", "Other"] } },
        { name: "view", in: "query", schema: { type: "string", enum: ["date", "stage"] }, description: "Switch grouped view mode" },
        { name: "from", in: "query", schema: { type: "string", format: "date" } },
        { name: "to", in: "query", schema: { type: "string", format: "date" } }
      ],
      responses: {
        200: {
          description: "Follow-ups list returned",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: {
                    type: "array",
                    items: { $ref: "#/components/schemas/FollowUp" }
                  }
                }
              }
            }
          }
        }
      }
    },
    post: {
      tags: ["CRM - Follow-ups"],
      summary: "Log Follow-up Activity (Call, Meeting, WhatsApp, Email)",
      description: "Log interaction with GPS coordinates, offline capture support, next follow-up reminder date, and optional audio/document recording attachment.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/CreateFollowUpRequest" }
          },
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["customer_id", "follow_up_type", "latitude", "longitude"],
              properties: {
                customer_id: { type: "string" },
                follow_up_type: { type: "string", enum: ["Call", "SMS", "WhatsApp", "Personal Meeting", "Online Meeting", "LinkedIn", "Email", "Other"] },
                remarks: { type: "string" },
                outcome: { type: "string" },
                next_follow_up_date: { type: "string", format: "date-time" },
                latitude: { type: "number" },
                longitude: { type: "number" },
                offline_captured: { type: "boolean" },
                attachment: { type: "string", format: "binary", description: "Audio recording file or visit proof photo" }
              }
            }
          }
        }
      },
      responses: {
        201: {
          description: "Follow-up logged successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  followUp: { $ref: "#/components/schemas/FollowUp" }
                }
              }
            }
          }
        }
      }
    }
  },

  "/api/crm/followups/trigger-reminders": {
    post: {
      tags: ["CRM - Follow-ups"],
      summary: "Trigger Follow-up Reminder Scan (Automated or Manual)",
      description: "Scans all follow-ups with next_follow_up_date due today or overdue, and dispatches automated in-app notifications and alerts to lead owners.",
      responses: {
        200: {
          description: "Reminders processed and dispatched",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Processed 8 due/overdue follow-up reminders" },
                  summary: {
                    type: "object",
                    properties: {
                      scanned: { type: "number", example: 15 },
                      dueToday: { type: "number", example: 5 },
                      overdue: { type: "number", example: 3 },
                      notificationsSent: { type: "number", example: 8 }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  },

  "/api/crm/followups/upload": {
    post: {
      tags: ["CRM - Follow-ups"],
      summary: "Upload Call Recording / Audio Proof File",
      description: "Uploads voice recording or call audio proof (MP3, WAV, M4A, OGG) to Cloudinary or storage.",
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["attachment"],
              properties: {
                attachment: { type: "string", format: "binary", description: "Audio or document file" }
              }
            }
          }
        }
      },
      responses: {
        201: {
          description: "File uploaded successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  fileUrl: { type: "string", example: "/uploads/crm-audio-recordings/call_recording_172700.mp3" },
                  fileName: { type: "string" }
                }
              }
            }
          }
        }
      }
    }
  },

  "/api/crm/followups/today": {
    get: {
      tags: ["CRM - Follow-ups"],
      summary: "Get Follow-ups Due Today",
      description: "Returns list of follow-up tasks scheduled for today's date for the current user.",
      responses: {
        200: {
          description: "Today's follow-ups returned",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { type: "array", items: { $ref: "#/components/schemas/FollowUp" } }
                }
              }
            }
          }
        }
      }
    }
  },

  "/api/crm/followups/upcoming": {
    get: {
      tags: ["CRM - Follow-ups"],
      summary: "Get Upcoming Follow-ups",
      description: "Returns follow-ups scheduled for future dates.",
      responses: {
        200: {
          description: "Upcoming follow-ups returned",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { type: "array", items: { $ref: "#/components/schemas/FollowUp" } }
                }
              }
            }
          }
        }
      }
    }
  },

  "/api/crm/followups/overdue": {
    get: {
      tags: ["CRM - Follow-ups"],
      summary: "Get Overdue Follow-ups",
      description: "Returns follow-ups where next_follow_up_date has passed without activity completion.",
      responses: {
        200: {
          description: "Overdue follow-ups returned",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { type: "array", items: { $ref: "#/components/schemas/FollowUp" } }
                }
              }
            }
          }
        }
      }
    }
  },

  "/api/crm/followups/by-date": {
    get: {
      tags: ["CRM - Follow-ups"],
      summary: "Get Date-Wise Grouped Follow-ups",
      description: "Returns follow-ups grouped into Today, Upcoming, and Overdue sections.",
      responses: {
        200: { description: "Date-wise follow-ups returned" }
      }
    }
  },

  "/api/crm/followups/by-stage": {
    get: {
      tags: ["CRM - Follow-ups"],
      summary: "Get Stage-Wise Grouped Follow-ups",
      description: "Returns follow-ups grouped by lead pipeline stage.",
      responses: {
        200: { description: "Stage-wise follow-ups returned" }
      }
    }
  },

  "/api/crm/followups/{id}": {
    get: {
      tags: ["CRM - Follow-ups"],
      summary: "Get Follow-up by ID",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      responses: {
        200: {
          description: "Follow-up returned",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  followUp: { $ref: "#/components/schemas/FollowUp" }
                }
              }
            }
          }
        },
        404: { description: "Follow-up not found" }
      }
    },
    put: {
      tags: ["CRM - Follow-ups"],
      summary: "Update Follow-up details & outcome",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      requestBody: {
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                remarks: { type: "string" },
                outcome: { type: "string" },
                next_follow_up_date: { type: "string", format: "date-time" }
              }
            }
          }
        }
      },
      responses: {
        200: { description: "Follow-up updated successfully" },
        404: { description: "Follow-up not found" }
      }
    },
    delete: {
      tags: ["CRM - Follow-ups"],
      summary: "Delete a follow-up by ID",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      responses: {
        200: { description: "Follow-up deleted successfully" },
        404: { description: "Follow-up not found" }
      }
    }
  },

  "/api/crm/followups/{id}/attachment": {
    post: {
      tags: ["CRM - Follow-ups"],
      summary: "Attach Recording / Document to existing Follow-up",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["attachment"],
              properties: {
                attachment: { type: "string", format: "binary" }
              }
            }
          }
        }
      },
      responses: {
        200: { description: "Attachment linked to follow-up successfully" },
        404: { description: "Follow-up not found" }
      }
    }
  },

  // -------------------------------------------------------------
  // SALES TARGETS & PERFORMANCE ENDPOINTS
  // -------------------------------------------------------------
  "/api/crm/targets": {
    get: {
      tags: ["CRM - Sales Targets & Performance"],
      summary: "Get Sales Targets List",
      description: "List configured sales targets with filters by user, company (Gitone/Niltone), periodType, and period.",
      parameters: [
        { name: "user", in: "query", schema: { type: "string" }, description: "Filter by sales representative User ObjectId" },
        { name: "company", in: "query", schema: { type: "string", enum: ["Niltone", "Gitone", "All"] } },
        { name: "periodType", in: "query", schema: { type: "string", enum: ["Monthly", "Quarterly", "Yearly"] } },
        { name: "period", in: "query", schema: { type: "string" }, description: "Period identifier (e.g. 2026-09)" },
        { name: "status", in: "query", schema: { type: "string", enum: ["Active", "Completed", "Cancelled"] } }
      ],
      responses: {
        200: {
          description: "Sales targets list returned",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: {
                    type: "array",
                    items: { $ref: "#/components/schemas/SalesTarget" }
                  }
                }
              }
            }
          }
        }
      }
    },
    post: {
      tags: ["CRM - Sales Targets & Performance"],
      summary: "Create or Update Sales Target",
      description: "Assigns targets for Revenue, Leads created, Orders won, and Quotations submitted for a sales representative.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/SalesTargetCreateRequest" }
          }
        }
      },
      responses: {
        201: {
          description: "Target created / updated successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Sales target saved successfully" },
                  data: { $ref: "#/components/schemas/SalesTarget" }
                }
              }
            }
          }
        }
      }
    }
  },

  "/api/crm/targets/performance": {
    get: {
      tags: ["CRM - Sales Targets & Performance"],
      summary: "Get Sales Performance Analytics (Target vs Actual)",
      description: "Calculates live target vs actual performance: closed revenue against target revenue, won orders against target orders, new leads against target leads, and percentage achievement.",
      parameters: [
        { name: "user", in: "query", schema: { type: "string" }, description: "Filter by User ObjectId" },
        { name: "company", in: "query", schema: { type: "string", enum: ["Niltone", "Gitone", "All"] }, default: "All" },
        { name: "periodType", in: "query", schema: { type: "string", enum: ["Monthly", "Quarterly", "Yearly"] }, default: "Monthly" },
        { name: "period", in: "query", schema: { type: "string" }, description: "Period code (e.g. 2026-09)" }
      ],
      responses: {
        200: {
          description: "Performance achievement metrics returned",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SalesPerformanceResponse" }
            }
          }
        }
      }
    }
  },

  "/api/crm/targets/{id}": {
    get: {
      tags: ["CRM - Sales Targets & Performance"],
      summary: "Get Target by ID",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      responses: {
        200: {
          description: "Target details returned",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { $ref: "#/components/schemas/SalesTarget" }
                }
              }
            }
          }
        },
        404: { description: "Target not found" }
      }
    },
    put: {
      tags: ["CRM - Sales Targets & Performance"],
      summary: "Update Sales Target",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                targetRevenue: { type: "number" },
                targetLeads: { type: "number" },
                targetOrders: { type: "number" },
                targetQuotations: { type: "number" },
                notes: { type: "string" },
                status: { type: "string", enum: ["Active", "Completed", "Cancelled"] }
              }
            }
          }
        }
      },
      responses: {
        200: { description: "Target updated successfully" },
        404: { description: "Target not found" }
      }
    },
    delete: {
      tags: ["CRM - Sales Targets & Performance"],
      summary: "Delete Sales Target",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      responses: {
        200: { description: "Target deleted successfully" },
        404: { description: "Target not found" }
      }
    }
  },

  // -------------------------------------------------------------
  // DAILY ACTIVITY REPORT (DSR) & CRM REPORTS
  // -------------------------------------------------------------
  "/api/crm/reports/daily-activity": {
    get: {
      tags: ["CRM - Reports"],
      summary: "Daily Activity Report / Daily Sales Report (DSR)",
      description: "Aggregates daily sales activities across sales reps: total calls made, client meetings conducted, WhatsApp messages, emails sent, new leads registered, quotations issued, and orders closed.",
      parameters: [
        { name: "date", in: "query", schema: { type: "string", format: "date" }, description: "Specific date (YYYY-MM-DD), defaults to today" },
        { name: "startDate", in: "query", schema: { type: "string", format: "date" }, description: "Optional start of date range" },
        { name: "endDate", in: "query", schema: { type: "string", format: "date" }, description: "Optional end of date range" },
        { name: "userId", in: "query", schema: { type: "string" }, description: "Filter by specific sales rep User ObjectId" },
        { name: "company", in: "query", schema: { type: "string", enum: ["Niltone", "Gitone", "All"] }, description: "Filter by operating company" }
      ],
      responses: {
        200: {
          description: "Daily activity summary and user breakdown returned",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/DailyActivityReportResponse" }
            }
          }
        }
      }
    }
  },

  // -------------------------------------------------------------
  // CRM ORDERS (Conversion from Approved Quotation, Edit, Delete)
  // -------------------------------------------------------------
  "/api/crm/orders": {
    get: {
      tags: ["CRM - Orders"],
      summary: "List all CRM Orders",
      description: "Fetches orders scoped by user role (Sales Executive sees own orders, Managers/Admins see all). Supports filtering by customer, status, and production_status.",
      parameters: [
        { name: "customer_id", in: "query", schema: { type: "string" }, description: "Filter by Lead/Customer ObjectId" },
        { name: "status", in: "query", schema: { type: "string", enum: ["Draft", "Confirmed", "In Production", "Ready for Dispatch", "Dispatched", "Delivered", "Cancelled"] } },
        { name: "production_status", in: "query", schema: { type: "string", enum: ["Pending", "In Progress", "Completed", "On Hold"] } }
      ],
      responses: {
        200: { description: "List of orders returned successfully" },
        401: { description: "Unauthorized" }
      }
    },
    post: {
      tags: ["CRM - Orders"],
      summary: "Create CRM Order (From Approved Quotation)",
      description: "Creates a new order from an Approved Quotation or direct customer order. Enforces mandatory expected_delivery_date and payment_terms.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["expected_delivery_date", "payment_terms"],
              properties: {
                customer_id: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8d9" },
                converted_from_quotation_id: { type: "string", example: "6699b0c2d3e4f5a6b7c8d9e0", description: "Mandatory for quotation conversion; must be Approved or Accepted" },
                products: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      product: { type: "string", example: "Powder Coating Service" },
                      description: { type: "string", example: "Architectural grade aluminium coating" },
                      customerColourCode: { type: "string", example: "NIC.1004" },
                      niltoneColourCode: { type: "string", example: "NILTON4" },
                      sizeMm: { type: "string", example: "3600" },
                      uom: { type: "string", example: "PCS" },
                      quantity: { type: "number", example: 100 },
                      rate: { type: "number", example: 45 },
                      amount: { type: "number", example: 4500 }
                    }
                  }
                },
                amount: { type: "number", example: 4500 },
                expected_delivery_date: { type: "string", format: "date", example: "2026-10-15" },
                payment_terms: { type: "string", example: "50% advance, 50% on dispatch" },
                responsible_employee: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8f0" },
                notes: { type: "string", example: "Handle with care" },
                isSpecsConfirmed: { type: "boolean", example: false, description: "True once technical & QC baseline is confirmed" },
                technicalParams: { type: "object", description: "Technical coating baseline parameters" },
                qcParams: { type: "object", description: "QC coating standards" }
              }
            }
          }
        }
      },
      responses: {
        201: { description: "Order created successfully" },
        400: { description: "Validation error or quotation not approved" }
      }
    }
  },
  "/api/crm/orders/{id}": {
    get: {
      tags: ["CRM - Orders"],
      summary: "Get CRM Order by ID or Order Number",
      parameters: [
        { name: "id", in: "path", required: true, description: "MongoDB _id or Order Number (e.g. ORD-123456-7890)", schema: { type: "string" } }
      ],
      responses: {
        200: { description: "Order details returned" },
        404: { description: "Order not found" }
      }
    },
    put: {
      tags: ["CRM - Orders"],
      summary: "Update CRM Order Details",
      description: "Updates order products, colour codes, technical/QC parameters, delivery date, or confirmation status.",
      parameters: [
        { name: "id", in: "path", required: true, description: "MongoDB _id or Order Number (e.g. ORD-123456-7890)", schema: { type: "string" } }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                products: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      product: { type: "string", example: "Zinc-flake Powder Coating" },
                      description: { type: "string", example: "Standard grade" },
                      customerColourCode: { type: "string", example: "NIC.1004" },
                      niltoneColourCode: { type: "string", example: "NILTON4" },
                      sizeMm: { type: "string", example: "3600" },
                      uom: { type: "string", example: "PCS" },
                      quantity: { type: "number", example: 150 },
                      rate: { type: "number", example: 50 },
                      amount: { type: "number", example: 7500 }
                    }
                  }
                },
                amount: { type: "number", example: 7500 },
                expected_delivery_date: { type: "string", format: "date", example: "2026-10-20" },
                payment_terms: { type: "string", example: "100% advance" },
                responsible_employee: { type: "string", example: "6699a8b1c2d3e4f5a6b7c8f0" },
                notes: { type: "string", example: "Customer requested quantity increase" },
                status: { type: "string", enum: ["Draft", "Confirmed", "In Production", "Ready for Dispatch", "DRAFT", "CONFIRMED"] },
                production_status: { type: "string", enum: ["Pending", "In Progress", "Completed", "On Hold"] },
                isSpecsConfirmed: { type: "boolean", example: true },
                technicalParams: { type: "object" },
                qcParams: { type: "object" }
              }
            }
          }
        }
      },
      responses: {
        200: { description: "Order updated successfully" },
        400: { description: "Cannot edit order in current status" },
        403: { description: "Access denied" },
        404: { description: "Order not found" }
      }
    },
    patch: {
      tags: ["CRM - Orders"],
      summary: "Partial Update CRM Order Details",
      description: "Partially updates order products, colour codes, technical parameters, or confirmation status.",
      parameters: [
        { name: "id", in: "path", required: true, description: "MongoDB _id or Order Number (e.g. ORD-123456-7890)", schema: { type: "string" } }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                products: { type: "array" },
                status: { type: "string" },
                isSpecsConfirmed: { type: "boolean" },
                technicalParams: { type: "object" },
                qcParams: { type: "object" }
              }
            }
          }
        }
      },
      responses: {
        200: { description: "Order updated successfully" },
        404: { description: "Order not found" }
      }
    },
    delete: {
      tags: ["CRM - Orders"],
      summary: "Delete CRM Order",
      description: "Deletes the CRM order and rolls back customer statistics. Blocked if order is Confirmed, in active production, or Dispatched.",
      parameters: [
        { name: "id", in: "path", required: true, description: "MongoDB _id or Order Number (e.g. ORD-123456-7890)", schema: { type: "string" } }
      ],
      responses: {
        200: { description: "Order deleted successfully" },
        400: { description: "Cannot delete order in active production or confirmed stage" },
        403: { description: "Access denied" },
        404: { description: "Order not found" }
      }
    }
  },
  "/api/crm/orders/{id}/confirm": {
    post: {
      tags: ["CRM - Orders"],
      summary: "Confirm Order & Push to ERP Production",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      responses: {
        200: { description: "Order confirmed and pushed to ERP" },
        404: { description: "Order not found" }
      }
    }
  },
  "/api/crm/orders/{id}/progress": {
    patch: {
      tags: ["CRM - Orders"],
      summary: "Update Production Progress of CRM Order",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                production_status: { type: "string", enum: ["Pending", "In Progress", "Completed", "On Hold"] },
                progress_notes: { type: "string" }
              }
            }
          }
        }
      },
      responses: {
        200: { description: "Progress updated successfully" },
        404: { description: "Order not found" }
      }
    }
  },
  "/api/crm/orders/{id}/dispatch": {
    patch: {
      tags: ["CRM - Orders"],
      summary: "Mark CRM Order as Dispatched",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                dispatch_date: { type: "string", format: "date" },
                tracking_number: { type: "string" },
                notes: { type: "string" }
              }
            }
          }
        }
      },
      responses: {
        200: { description: "Order dispatched successfully" },
        404: { description: "Order not found" }
      }
    }
  },

  // -------------------------------------------------------------
  // COMMUNICATION LOGS ENDPOINTS
  // -------------------------------------------------------------
  "/api/crm/communications": {
    get: {
      tags: ["CRM - Communications"],
      summary: "Get CRM Communication Logs with Filters & Search",
      description: "Retrieve client interactions (Calls, WhatsApp, Email, Meetings) supporting channel, direction, timeframe, lead, and text search.",
      parameters: [
        { name: "channel", in: "query", schema: { type: "string", enum: ["All", "Call", "WhatsApp", "Email", "Meeting", "Video Call", "SMS"] }, description: "Filter by communication channel" },
        { name: "direction", in: "query", schema: { type: "string", enum: ["All", "Outbound", "Inbound"] }, description: "Filter by direction" },
        { name: "status", in: "query", schema: { type: "string" }, description: "Filter by outcome status" },
        { name: "lead_id", in: "query", schema: { type: "string" }, description: "Filter by LeadCustomer MongoDB ObjectId or customerId" },
        { name: "company", in: "query", schema: { type: "string" }, description: "Filter by client company name" },
        { name: "search", in: "query", schema: { type: "string" }, description: "Search query across company, subject, notes, or contact person" },
        { name: "timeframe", in: "query", schema: { type: "string", enum: ["all", "today", "week", "month"] }, description: "Timeframe filter" },
        { name: "page", in: "query", schema: { type: "integer", default: 1 }, description: "Page number" },
        { name: "limit", in: "query", schema: { type: "integer", default: 50 }, description: "Items per page" }
      ],
      responses: {
        200: {
          description: "List of communication records and metrics",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  total: { type: "integer", example: 12 },
                  count: { type: "integer", example: 12 },
                  metrics: {
                    type: "object",
                    properties: {
                      total: { type: "integer", example: 12 },
                      calls: { type: "integer", example: 5 },
                      whatsapps: { type: "integer", example: 4 },
                      emails: { type: "integer", example: 2 },
                      meetings: { type: "integer", example: 1 }
                    }
                  },
                  data: {
                    type: "array",
                    items: { $ref: "#/components/schemas/CommunicationLog" }
                  }
                }
              }
            }
          }
        },
        401: { description: "Unauthorized" }
      }
    },
    post: {
      tags: ["CRM - Communications"],
      summary: "Log a new Client Communication",
      description: "Creates an interaction record in MongoDB, automatically appends to CustomerHistory timeline, and optionally schedules a FollowUp task.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/CommunicationCreateRequest" }
          }
        }
      },
      responses: {
        201: {
          description: "Communication logged successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Communication log created successfully" },
                  data: { $ref: "#/components/schemas/CommunicationLog" }
                }
              }
            }
          }
        },
        400: { description: "Validation error — missing required fields" },
        401: { description: "Unauthorized" }
      }
    }
  },
  "/api/crm/communications/metrics": {
    get: {
      tags: ["CRM - Communications"],
      summary: "Get Communication Summary Metrics",
      description: "Aggregated counters for Total, Calls, WhatsApp Chats, Emails, and Meetings.",
      responses: {
        200: {
          description: "Aggregated communication metrics",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  metrics: {
                    type: "object",
                    properties: {
                      total: { type: "integer", example: 12 },
                      calls: { type: "integer", example: 5 },
                      whatsapps: { type: "integer", example: 4 },
                      emails: { type: "integer", example: 2 },
                      meetings: { type: "integer", example: 1 }
                    }
                  }
                }
              }
            }
          }
        },
        401: { description: "Unauthorized" }
      }
    }
  },
  "/api/crm/communications/{id}": {
    get: {
      tags: ["CRM - Communications"],
      summary: "Get Single Communication Log",
      parameters: [
        { name: "id", in: "path", required: true, description: "Communication MongoDB _id", schema: { type: "string" } }
      ],
      responses: {
        200: {
          description: "Communication log details",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { $ref: "#/components/schemas/CommunicationLog" }
                }
              }
            }
          }
        },
        404: { description: "Communication log not found" }
      }
    },
    put: {
      tags: ["CRM - Communications"],
      summary: "Update Communication Log",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/CommunicationCreateRequest" }
          }
        }
      },
      responses: {
        200: { description: "Communication log updated successfully" },
        404: { description: "Communication log not found" }
      }
    },
    delete: {
      tags: ["CRM - Communications"],
      summary: "Delete Communication Log",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string" } }
      ],
      responses: {
        200: { description: "Communication log deleted successfully" },
        404: { description: "Communication log not found" }
      }
    }
  }
};

module.exports = {
  crmTags,
  crmSchemas,
  crmPaths
};

