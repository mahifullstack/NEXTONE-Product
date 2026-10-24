const swaggerUi = require("swagger-ui-express");

const swaggerDocument = {
  "openapi": "3.0.0",
  "info": {
    "title": "Niltone API Documentation",
    "version": "1.0.0",
    "description": "\n## Internal Employee Task Tracking & Management Module Backend\nComplete backend API documentation for internal task creation, team assignment, lifecycle transitions, recurring frequency scheduling, holiday calendar, weekly off rules, doer score calculation, and performance reports.\n\n    ",
    "contact": {
      "name": "Niltone Backend Support"
    }
  },
  "servers": [
    {
      "url": "/",
      "description": "Current Server (Same Origin)"
    },
    {
      "url": "http://localhost:5000",
      "description": "Local Development Server"
    }
  ],
  "components": {
    "securitySchemes": {
      "bearerAuth": {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT",
        "description": "Enter your JWT token obtained from `/api/auth/login`"
      }
    },
    "schemas": {
      "User": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6a9bbf8a4d990c0197440533"
          },
          "name": {
            "type": "string",
            "example": "Pooja Verma"
          },
          "email": {
            "type": "string",
            "example": "salesexecutive@niltone.com"
          },
          "role": {
            "type": "string",
            "enum": [
              "admin",
              "sales_manager",
              "sales_executive"
            ],
            "example": "sales_executive"
          },
          "reportingManager": {
            "type": "string",
            "example": "6a9bbf8a4d990c0197440532"
          },
          "isActive": {
            "type": "boolean",
            "example": true
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "Task": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6a9bbf8a4d990c0197440544"
          },
          "title": {
            "type": "string",
            "example": "Follow-up with Enterprise Client for Product Demo"
          },
          "description": {
            "type": "string",
            "example": "Reach out to Acme Corp for scheduling live product demo"
          },
          "assignedTo": {
            "$ref": "#/components/schemas/User"
          },
          "assignedBy": {
            "$ref": "#/components/schemas/User"
          },
          "createdDate": {
            "type": "string",
            "format": "date-time"
          },
          "dueDate": {
            "type": "string",
            "format": "date-time"
          },
          "priority": {
            "type": "string",
            "enum": [
              "low",
              "medium",
              "high",
              "urgent"
            ],
            "example": "high"
          },
          "status": {
            "type": "string",
            "enum": [
              "pending",
              "in_progress",
              "completed",
              "delayed",
              "cancelled"
            ],
            "example": "pending"
          },
          "frequency": {
            "type": "string",
            "enum": [
              "one_time",
              "daily",
              "weekly",
              "fortnight",
              "fortnightly",
              "monthly",
              "quarterly",
              "yearly",
              "fourth_quarterly",
              "custom"
            ],
            "example": "one_time"
          },
          "frequencyConfig": {
            "type": "object",
            "properties": {
              "offConfig": {
                "type": "array",
                "items": {
                  "type": "string"
                }
              },
              "customRule": {
                "type": "object"
              }
            }
          },
          "attachmentRule": {
            "type": "string",
            "enum": [
              "compulsory",
              "optional",
              "not_required"
            ],
            "example": "optional"
          },
          "attachments": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "fileUrl": {
                  "type": "string",
                  "example": "/uploads/task-proof/signed_mom.pdf"
                },
                "uploadedAt": {
                  "type": "string",
                  "format": "date-time"
                }
              }
            }
          },
          "remarks": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "text": {
                  "type": "string",
                  "example": "Task progress note"
                },
                "addedBy": {
                  "type": "string"
                },
                "addedAt": {
                  "type": "string",
                  "format": "date-time"
                }
              }
            }
          },
          "completionDate": {
            "type": "string",
            "format": "date-time",
            "nullable": true
          },
          "isOnTime": {
            "type": "boolean",
            "nullable": true
          },
          "parentTaskId": {
            "type": "string",
            "nullable": true
          }
        }
      },
      "Notification": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6a9e7905fc061ff3c0b24ddb"
          },
          "recipient": {
            "$ref": "#/components/schemas/User"
          },
          "sender": {
            "$ref": "#/components/schemas/User",
            "nullable": true
          },
          "taskId": {
            "$ref": "#/components/schemas/Task",
            "nullable": true
          },
          "type": {
            "type": "string",
            "enum": [
              "task_created",
              "task_assigned",
              "task_due_soon",
              "task_overdue",
              "task_completed",
              "task_status_changed",
              "task_remark_added",
              "task_attachment_added",
              "task_cancelled",
              "recurring_task_generated"
            ],
            "example": "task_created"
          },
          "title": {
            "type": "string",
            "example": "Task Created Successfully"
          },
          "message": {
            "type": "string",
            "example": "Task \"Client Demo\" created successfully and assigned to Pooja Verma."
          },
          "isRead": {
            "type": "boolean",
            "example": false
          },
          "readAt": {
            "type": "string",
            "format": "date-time",
            "nullable": true
          },
          "meta": {
            "type": "object"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "Department": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6a9e5d7af8bc3b84f42b05b0"
          },
          "departmentName": {
            "type": "string",
            "example": "Sales & Marketing"
          },
          "departmentCode": {
            "type": "string",
            "example": "SALES"
          },
          "description": {
            "type": "string",
            "example": "Sales and customer operations"
          },
          "isActive": {
            "type": "boolean",
            "example": true
          },
          "status": {
            "type": "string",
            "example": "Active",
            "enum": [
              "Active",
              "Inactive"
            ]
          },
          "designationCount": {
            "type": "number",
            "example": 2
          },
          "roleCount": {
            "type": "number",
            "example": 2
          },
          "userCount": {
            "type": "number",
            "example": 6
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "Designation": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6a9e5d7af8bc3b84f42b05b2"
          },
          "designationName": {
            "type": "string",
            "example": "Regional Sales Manager"
          },
          "designationCode": {
            "type": "string",
            "example": "SALES_MGR"
          },
          "department": {
            "$ref": "#/components/schemas/Department"
          },
          "level": {
            "type": "number",
            "example": 3
          },
          "description": {
            "type": "string",
            "example": "Managerial authority over regional teams"
          },
          "isActive": {
            "type": "boolean",
            "example": true
          },
          "status": {
            "type": "string",
            "example": "Active",
            "enum": [
              "Active",
              "Inactive"
            ]
          },
          "roleCount": {
            "type": "number",
            "example": 1
          },
          "userCount": {
            "type": "number",
            "example": 2
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "Role": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6a9e5d7af8bc3b84f42b05b5"
          },
          "roleName": {
            "type": "string",
            "example": "sales_manager"
          },
          "roleCode": {
            "type": "string",
            "example": "SALES_MANAGER"
          },
          "department": {
            "$ref": "#/components/schemas/Department"
          },
          "designation": {
            "$ref": "#/components/schemas/Designation"
          },
          "module": {
            "type": "string",
            "enum": [
              "TASK",
              "CRM",
              "ERP",
              "ALL"
            ],
            "example": "TASK"
          },
          "permissions": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "view_task",
              "create_task",
              "assign_task",
              "complete_task",
              "view_task_reports"
            ]
          },
          "description": {
            "type": "string",
            "example": "Sales Manager role overseeing regional team"
          },
          "isSystem": {
            "type": "boolean",
            "example": true
          },
          "isActive": {
            "type": "boolean",
            "example": true
          },
          "status": {
            "type": "string",
            "example": "Active",
            "enum": [
              "Active",
              "Inactive"
            ]
          },
          "userCount": {
            "type": "number",
            "example": 2
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "Area": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa89f1023ad12b9c9f01201"
          },
          "area_name": {
            "type": "string",
            "example": "Surat Central"
          },
          "city": {
            "type": "string",
            "example": "Surat"
          },
          "state": {
            "type": "string",
            "example": "Gujarat"
          },
          "country": {
            "type": "string",
            "example": "India"
          },
          "pincode": {
            "type": "string",
            "example": "395003"
          },
          "assigned_sales_manager": {
            "type": "object",
            "properties": {
              "_id": {
                "type": "string"
              },
              "name": {
                "type": "string",
                "example": "Ramesh Patel"
              },
              "email": {
                "type": "string",
                "example": "ramesh@niltone.com"
              },
              "role": {
                "type": "string",
                "example": "sales_manager"
              }
            }
          },
          "assigned_executives": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "_id": {
                  "type": "string"
                },
                "name": {
                  "type": "string",
                  "example": "Suresh Shah"
                },
                "email": {
                  "type": "string",
                  "example": "suresh@niltone.com"
                },
                "role": {
                  "type": "string",
                  "example": "sales_executive"
                }
              }
            }
          },
          "is_active": {
            "type": "boolean",
            "example": true
          }
        }
      },
      "PrintSnapshot": {
        "type": "object",
        "properties": {
          "customerName": {
            "type": "string",
            "example": "Shreeji Aluminium Fab"
          },
          "customerCode": {
            "type": "string",
            "example": "CUST-001"
          },
          "orderNumber": {
            "type": "string",
            "example": "SO-20260918-001"
          },
          "bundleNumber": {
            "type": "string",
            "example": "BDL-20260918-0001"
          },
          "itemName": {
            "type": "string",
            "example": "Curtain Wall Section 65mm"
          },
          "niltoneColourCode": {
            "type": "string",
            "example": "RAL 7016 Anthracite Grey"
          },
          "customerColourCode": {
            "type": "string",
            "example": "NIC.1004"
          },
          "sizeMM": {
            "type": "number",
            "example": 3600
          },
          "totalPcsPacked": {
            "type": "integer",
            "example": 10
          },
          "packingType": {
            "type": "string",
            "example": "Customised Wrapping"
          },
          "dateGenerated": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "NotificationTypeMaster": {
        "type": "object",
        "properties": {
          "typeKey": {
            "type": "string",
            "example": "NEW_CUSTOMER_ORDER"
          },
          "name": {
            "type": "string",
            "example": "New Customer Order Received"
          },
          "description": {
            "type": "string",
            "example": "Triggered when a new order is received"
          },
          "sourceModule": {
            "type": "string",
            "example": "Module 5 / Orders"
          },
          "defaultChannels": {
            "type": "array",
            "items": {
              "type": "string",
              "enum": [
                "IN_APP",
                "WHATSAPP",
                "SMS",
                "EMAIL"
              ]
            },
            "example": [
              "IN_APP",
              "EMAIL"
            ]
          },
          "recipientRoles": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "admin",
              "sales_manager",
              "production_manager"
            ]
          },
          "titleTemplate": {
            "type": "string",
            "example": "New Order Received: {{orderNumber}}"
          },
          "messageTemplate": {
            "type": "string",
            "example": "New order {{orderNumber}} received from {{customerName}} for {{itemCount}} item(s) totalling ₹{{orderValue}}."
          },
          "allowedTokens": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "orderNumber",
              "customerName",
              "itemCount",
              "orderValue"
            ]
          },
          "isActive": {
            "type": "boolean",
            "example": true
          }
        }
      },
      "SendNotificationRequest": {
        "type": "object",
        "required": [
          "typeKey"
        ],
        "properties": {
          "typeKey": {
            "type": "string",
            "example": "NEW_CUSTOMER_ORDER",
            "description": "One of the 14 catalog type keys or custom key"
          },
          "recipient": {
            "type": "string",
            "example": "6a9bbf8a4d990c0197440533",
            "description": "Target user ID, or leave blank to fan out to default recipientRoles"
          },
          "channels": {
            "type": "array",
            "items": {
              "type": "string",
              "enum": [
                "IN_APP",
                "WHATSAPP",
                "SMS",
                "EMAIL"
              ]
            },
            "example": [
              "IN_APP"
            ],
            "description": "Override target channels (optional)"
          },
          "sourceModule": {
            "type": "string",
            "example": "Module 5 / Orders"
          },
          "sourceRefId": {
            "type": "string",
            "example": "ORD-2026-0042"
          },
          "dynamicData": {
            "type": "object",
            "example": {
              "orderNumber": "ORD-2026-0042",
              "customerName": "Metals Ltd",
              "itemCount": 5,
              "orderValue": 120000
            }
          },
          "dedupeKey": {
            "type": "string",
            "example": "ORD_2026_0042_CREATED",
            "description": "Optional 24h deduplication key"
          }
        }
      },
      "CreatePlantMasterRequest": {
        "type": "object",
        "required": [
          "plantCode",
          "plantNumber",
          "plantLocation",
          "plantName"
        ],
        "properties": {
          "plantCode": {
            "type": "string",
            "example": "UNIT4",
            "description": "Unique identifier (auto-normalized to uppercase and trimmed). Immutable once created."
          },
          "plantNumber": {
            "type": "integer",
            "example": 4,
            "description": "Sequential display number (unique across system). Immutable once created."
          },
          "plantLocation": {
            "type": "string",
            "example": "Plot 88, Sachin GIDC, Surat",
            "description": "Physical address / location of the facility"
          },
          "plantName": {
            "type": "string",
            "example": "Unit 4 - Heavy Structure Coating",
            "description": "Descriptive display name of the facility"
          }
        }
      },
      "PlantMaster": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6ab22c9e4501a47890123001"
          },
          "plantCode": {
            "type": "string",
            "example": "UNIT1",
            "description": "Unique immutable identifier used across all transactional modules (e.g. UNIT1, UNIT2)"
          },
          "plantNumber": {
            "type": "integer",
            "example": 1,
            "description": "Unique sequential display number (e.g. 1, 2, 3). Immutable once created."
          },
          "plantLocation": {
            "type": "string",
            "example": "Plot 12, GIDC Pandesara, Surat",
            "description": "Physical address / area of the plant"
          },
          "plantName": {
            "type": "string",
            "example": "Unit 1 - Main Production",
            "description": "Display name of physical unit"
          },
          "status": {
            "type": "string",
            "enum": [
              "ACTIVE",
              "INACTIVE"
            ],
            "example": "ACTIVE"
          },
          "createdBy": {
            "type": "object",
            "properties": {
              "_id": {
                "type": "string"
              },
              "name": {
                "type": "string",
                "example": "Admin User"
              },
              "email": {
                "type": "string",
                "example": "admin@niltone.com"
              },
              "role": {
                "type": "string",
                "example": "admin"
              }
            }
          },
          "updatedBy": {
            "type": "object",
            "properties": {
              "_id": {
                "type": "string"
              },
              "name": {
                "type": "string",
                "example": "Admin User"
              },
              "email": {
                "type": "string",
                "example": "admin@niltone.com"
              },
              "role": {
                "type": "string",
                "example": "admin"
              }
            }
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "UpdatePlantMasterRequest": {
        "type": "object",
        "properties": {
          "plantName": {
            "type": "string",
            "example": "Unit 4 - Heavy Structure Coating (Expanded)",
            "description": "Editable display name"
          },
          "plantLocation": {
            "type": "string",
            "example": "Plot 88-90, Sachin GIDC, Surat",
            "description": "Editable physical address / location"
          }
        }
      },
      "Customer": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa89f1023ad12b9c9f01200"
          },
          "customerCode": {
            "type": "string",
            "example": "C-001"
          },
          "niltoneCode": {
            "type": "string",
            "example": "NILTON1",
            "description": "Internal Niltone Code linked to customerCode (e.g. C-001 -> NILTON1)"
          },
          "customerName": {
            "type": "string",
            "example": "Acme Textiles"
          },
          "companyName": {
            "type": "string",
            "example": "Acme Textiles Pvt Ltd"
          },
          "contactPersons": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/ContactPerson"
            }
          },
          "gstDetails": {
            "$ref": "#/components/schemas/GSTDetails"
          },
          "billingAddress": {
            "$ref": "#/components/schemas/CustomerAddress"
          },
          "deliveryAddress": {
            "$ref": "#/components/schemas/DeliveryAddress"
          },
          "category": {
            "type": "string",
            "enum": [
              "Retail",
              "Wholesale",
              "Corporate",
              "Government",
              "Dealer",
              "Distributor",
              "OEM",
              "Other"
            ],
            "example": "Corporate"
          },
          "categoryCode": {
            "type": "string",
            "example": "1",
            "description": "Customer Category Code (e.g. 1, 2, SUB...)"
          },
          "customerRequirements": {
            "type": "string",
            "example": "Regular supplier for industrial yarn dyeing machines"
          },
          "specialInstructions": {
            "type": "string",
            "example": "Delivery strictly between 9 AM and 5 PM on weekdays"
          },
          "technicalRequirements": {
            "type": "string",
            "example": "Requires 415V 3-phase power compatibility, stainless steel grade SS316"
          },
          "qcRequirements": {
            "type": "string",
            "example": "Mill test certificate required with each shipment"
          },
          "documents": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/CustomerDocument"
            }
          },
          "paymentTerms": {
            "type": "string",
            "example": "Net 30"
          },
          "status": {
            "type": "string",
            "enum": [
              "Active",
              "Inactive"
            ],
            "example": "Active"
          },
          "isActive": {
            "type": "boolean",
            "example": true
          },
          "isDeleted": {
            "type": "boolean",
            "example": false
          },
          "leadId": {
            "type": "string",
            "example": "6aa78c250aa2f4e41aff5d47"
          },
          "createdBy": {
            "type": "object",
            "properties": {
              "_id": {
                "type": "string"
              },
              "name": {
                "type": "string",
                "example": "Admin User"
              },
              "email": {
                "type": "string",
                "example": "admin@niltone.com"
              },
              "role": {
                "type": "string",
                "example": "admin"
              }
            }
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "ContactPerson": {
        "type": "object",
        "required": [
          "name",
          "mobile"
        ],
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa89f1023ad12b9c9f01201"
          },
          "name": {
            "type": "string",
            "example": "Rajesh Sharma"
          },
          "mobile": {
            "type": "string",
            "example": "9876543210"
          },
          "email": {
            "type": "string",
            "example": "rajesh@acmetextiles.com"
          },
          "designation": {
            "type": "string",
            "example": "Procurement Head"
          },
          "isPrimary": {
            "type": "boolean",
            "example": true
          }
        }
      },
      "GSTDetails": {
        "type": "object",
        "properties": {
          "gstNumber": {
            "type": "string",
            "example": "24AAAAA0000A1Z5"
          },
          "panNumber": {
            "type": "string",
            "example": "AAAAA0000A"
          },
          "legalName": {
            "type": "string",
            "example": "Acme Textiles Private Limited"
          },
          "tradeName": {
            "type": "string",
            "example": "Acme Fabrics"
          },
          "gstStatus": {
            "type": "string",
            "enum": [
              "Active",
              "Cancelled",
              "Suspended",
              "Unregistered",
              "Other"
            ],
            "example": "Active"
          },
          "registeredState": {
            "type": "string",
            "example": "Gujarat"
          },
          "stateCode": {
            "type": "string",
            "example": "24"
          }
        }
      },
      "CustomerAddress": {
        "type": "object",
        "required": [
          "city"
        ],
        "properties": {
          "addressLine1": {
            "type": "string",
            "example": "Plot No. 45, GIDC Pandesara"
          },
          "addressLine2": {
            "type": "string",
            "example": "Near Water Tank"
          },
          "city": {
            "type": "string",
            "example": "Surat"
          },
          "state": {
            "type": "string",
            "example": "Gujarat"
          },
          "pincode": {
            "type": "string",
            "example": "394221"
          },
          "country": {
            "type": "string",
            "example": "India"
          }
        }
      },
      "DeliveryAddress": {
        "type": "object",
        "properties": {
          "addressLine1": {
            "type": "string",
            "example": "Factory Shed 12, Sachin Industrial Area"
          },
          "addressLine2": {
            "type": "string",
            "example": "Road No. 6"
          },
          "city": {
            "type": "string",
            "example": "Surat"
          },
          "state": {
            "type": "string",
            "example": "Gujarat"
          },
          "pincode": {
            "type": "string",
            "example": "394230"
          },
          "country": {
            "type": "string",
            "example": "India"
          },
          "sameAsBilling": {
            "type": "boolean",
            "example": false
          }
        }
      },
      "CreateQuotationRequest": {
        "type": "object",
        "required": [
          "customerId",
          "validUntil",
          "items"
        ],
        "properties": {
          "customerId": {
            "type": "string",
            "example": "6aa7d1340fdf7d458763d1be",
            "description": "Existing customer MongoDB ID or Customer Code (e.g. C-001 / NILTON1)"
          },
          "quotationDate": {
            "type": "string",
            "format": "date",
            "example": "2026-09-15"
          },
          "validUntil": {
            "type": "string",
            "format": "date",
            "example": "2026-09-30"
          },
          "items": {
            "type": "array",
            "items": {
              "type": "object",
              "required": [
                "productOrService",
                "quantity",
                "rate"
              ],
              "properties": {
                "productOrService": {
                  "type": "string",
                  "example": "Powder Coating Service"
                },
                "productCode": {
                  "type": "string",
                  "example": "PC-AL-WHITE"
                },
                "customerColourCode": {
                  "type": "string",
                  "example": "NIC.1004",
                  "description": "Customer Colour Code"
                },
                "niltoneColourCode": {
                  "type": "string",
                  "example": "NILTON4",
                  "description": "Niltone Colour code"
                },
                "description": {
                  "type": "string",
                  "example": "Pure Polyester Glossy White RAL 9016 coating"
                },
                "quantity": {
                  "type": "number",
                  "example": 100
                },
                "uom": {
                  "type": "string",
                  "example": "Meter"
                },
                "rate": {
                  "type": "number",
                  "example": 50
                },
                "discount": {
                  "type": "number",
                  "example": 5
                },
                "taxPercent": {
                  "type": "number",
                  "example": 18
                }
              }
            }
          },
          "paymentTerms": {
            "type": "string",
            "example": "50% advance, 50% on delivery"
          },
          "deliveryTerms": {
            "type": "string",
            "example": "5-7 working days after receipt of material"
          },
          "termsAndConditions": {
            "type": "string",
            "example": "1. Quotation valid until specified date.\n2. Taxes extra as applicable.\n3. Delivery within 7 working days."
          },
          "notes": {
            "type": "string",
            "example": "Special surface cleaning requested"
          }
        }
      },
      "Quotation": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa99e1201ab34cd56ef7800"
          },
          "quotationNo": {
            "type": "string",
            "example": "QT-00001"
          },
          "quotationDate": {
            "type": "string",
            "format": "date-time"
          },
          "validUntil": {
            "type": "string",
            "format": "date-time"
          },
          "customerId": {
            "type": "string",
            "example": "6aa7d1340fdf7d458763d1be"
          },
          "customerCode": {
            "type": "string",
            "example": "C-001"
          },
          "customerName": {
            "type": "string",
            "example": "Alpha Textiles"
          },
          "companyName": {
            "type": "string",
            "example": "Alpha Textiles Pvt Ltd"
          },
          "items": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/QuotationItem"
            }
          },
          "subtotal": {
            "type": "number",
            "example": 5000
          },
          "discountTotal": {
            "type": "number",
            "example": 250
          },
          "taxableAmount": {
            "type": "number",
            "example": 4750
          },
          "taxTotal": {
            "type": "number",
            "example": 855
          },
          "grandTotal": {
            "type": "number",
            "example": 5605
          },
          "paymentTerms": {
            "type": "string",
            "example": "50% advance"
          },
          "deliveryTerms": {
            "type": "string",
            "example": "As discussed"
          },
          "status": {
            "type": "string",
            "enum": [
              "DRAFT",
              "PENDING_APPROVAL",
              "APPROVED",
              "SENT",
              "ACCEPTED",
              "REJECTED",
              "EXPIRED",
              "CANCELLED"
            ],
            "example": "DRAFT"
          },
          "revisionNumber": {
            "type": "number",
            "example": 0
          },
          "parentQuotationId": {
            "type": "string",
            "example": null
          },
          "createdBy": {
            "type": "string",
            "example": "6aa89f1023ad12b9c9f01200"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "RejectQuotationRequest": {
        "type": "object",
        "required": [
          "reason"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "example": "Customer requested lower pricing on volume commitment"
          }
        }
      },
      "CreateSalesOrderFromQuotationRequest": {
        "type": "object",
        "required": [
          "quotationId"
        ],
        "properties": {
          "quotationId": {
            "type": "string",
            "example": "6aa99e1201ab34cd56ef7800",
            "description": "MongoDB ID of APPROVED Quotation (PRD Rule 1)"
          },
          "expectedDeliveryDate": {
            "type": "string",
            "format": "date",
            "example": "2026-09-25"
          },
          "priority": {
            "type": "string",
            "enum": [
              "LOW",
              "NORMAL",
              "HIGH"
            ],
            "default": "NORMAL"
          },
          "materialCategory": {
            "type": "string",
            "enum": [
              "WITH_PRETREATMENT",
              "WITHOUT_PRETREATMENT"
            ],
            "default": "WITH_PRETREATMENT",
            "description": "Determines whether Module 11 Pretreatment routing applies"
          },
          "technicalParams": {
            "$ref": "#/components/schemas/TechnicalParams"
          },
          "qcParams": {
            "$ref": "#/components/schemas/QcParams"
          },
          "customerRequirements": {
            "type": "string",
            "example": "Double coat on outer exposed flanges"
          },
          "specialInstructions": {
            "type": "string",
            "example": "Pack with foam interleaves"
          }
        }
      },
      "SalesOrder": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa99e1201ab34cd56ef7900"
          },
          "orderNumber": {
            "type": "string",
            "example": "SO-00001"
          },
          "orderDate": {
            "type": "string",
            "format": "date-time"
          },
          "customer": {
            "type": "string",
            "example": "6aa7d1340fdf7d458763d1be"
          },
          "customerCode": {
            "type": "string",
            "example": "C-001"
          },
          "customerName": {
            "type": "string",
            "example": "Apex Windows & Facades"
          },
          "quotation": {
            "type": "string",
            "example": "6aa99e1201ab34cd56ef7800"
          },
          "quotationNumber": {
            "type": "string",
            "example": "QUO-00001"
          },
          "item": {
            "type": "string",
            "example": "Aluminium Section Powder Coating"
          },
          "qty": {
            "type": "number",
            "example": 500
          },
          "customerColourCode": {
            "type": "string",
            "example": "NIC.1004"
          },
          "niltoneColourCode": {
            "type": "string",
            "example": "NILTON4"
          },
          "sizeHeight": {
            "type": "string",
            "example": "12 FT"
          },
          "uom": {
            "type": "string",
            "example": "PCS"
          },
          "sizeMM": {
            "type": "number",
            "example": 3657.6
          },
          "materialCategory": {
            "type": "string",
            "enum": [
              "WITH_PRETREATMENT",
              "WITHOUT_PRETREATMENT"
            ]
          },
          "rate": {
            "type": "number",
            "example": 45
          },
          "totalOrderValue": {
            "type": "number",
            "example": 22500
          },
          "paymentTerms": {
            "type": "string",
            "example": "50% advance, balance against delivery"
          },
          "advanceRequired": {
            "type": "boolean",
            "example": true
          },
          "expectedDeliveryDate": {
            "type": "string",
            "format": "date"
          },
          "priority": {
            "type": "string",
            "enum": [
              "LOW",
              "NORMAL",
              "HIGH"
            ]
          },
          "technicalParams": {
            "$ref": "#/components/schemas/TechnicalParams"
          },
          "qcParams": {
            "$ref": "#/components/schemas/QcParams"
          },
          "status": {
            "type": "string",
            "enum": [
              "DRAFT",
              "PENDING_APPROVAL",
              "CONFIRMED",
              "RELEASED",
              "READY_FOR_RECEIVING",
              "MATERIAL_RECEIVED",
              "IN_PRODUCTION",
              "DISPATCHED",
              "BILLED",
              "CLOSED",
              "CANCELLED"
            ]
          },
          "statusHistory": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/StatusHistoryEntry"
            }
          },
          "amendments": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/AmendmentEntry"
            }
          },
          "createdBy": {
            "type": "string",
            "example": "6a9bbf8a4d990c0197440533"
          },
          "approvedBy": {
            "type": "string",
            "example": "6a9bbf8a4d990c0197440532"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "ApproveSalesOrderRequest": {
        "type": "object",
        "properties": {
          "remark": {
            "type": "string",
            "example": "Approved and committed to production schedule"
          }
        }
      },
      "AmendSalesOrderRequest": {
        "type": "object",
        "required": [
          "reason",
          "changedFields"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "example": "Customer revised delivery date and increased quantity"
          },
          "changedFields": {
            "type": "object",
            "example": {
              "qty": 600,
              "expectedDeliveryDate": "2026-09-30",
              "customerColourCode": "NIC.2001"
            }
          }
        }
      },
      "RejectSalesOrderRequest": {
        "type": "object",
        "required": [
          "reason"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "example": "Customer cancelled project before sending material"
          }
        }
      },
      "UpdateSalesOrderRequest": {
        "type": "object",
        "properties": {
          "item": {
            "type": "string",
            "example": "Aluminium Extrusion Powder Coating"
          },
          "qty": {
            "type": "number",
            "example": 250
          },
          "rate": {
            "type": "number",
            "example": 65
          },
          "customerColourCode": {
            "type": "string",
            "example": "RAL 9016"
          },
          "niltoneColourCode": {
            "type": "string",
            "example": "NIL-WHT-01"
          },
          "sizeHeight": {
            "type": "string",
            "example": "3000 mm"
          },
          "uom": {
            "type": "string",
            "example": "PCS"
          },
          "sizeMM": {
            "type": "number",
            "example": 3000
          },
          "materialCategory": {
            "type": "string",
            "enum": [
              "WITH_PRETREATMENT",
              "WITHOUT_PRETREATMENT"
            ],
            "example": "WITH_PRETREATMENT"
          },
          "expectedDeliveryDate": {
            "type": "string",
            "format": "date",
            "example": "2026-10-15"
          },
          "priority": {
            "type": "string",
            "enum": [
              "LOW",
              "NORMAL",
              "HIGH",
              "URGENT"
            ],
            "example": "NORMAL"
          },
          "paymentTerms": {
            "type": "string",
            "example": "50% advance, 50% on delivery"
          },
          "advanceRequired": {
            "type": "boolean",
            "example": false
          },
          "advancePercent": {
            "type": "number",
            "example": 0
          },
          "customerRequirements": {
            "type": "string",
            "example": "Uniform film thickness with zero orange peel"
          },
          "specialInstructions": {
            "type": "string",
            "example": "Wrap individually in bubble film"
          },
          "notes": {
            "type": "string",
            "example": "Urgent turnaround requested by customer"
          },
          "technicalParams": {
            "$ref": "#/components/schemas/TechnicalParams"
          },
          "qcParams": {
            "$ref": "#/components/schemas/QcParams"
          },
          "reason": {
            "type": "string",
            "example": "Revised delivery schedule and enhanced quantity"
          }
        }
      },
      "DeleteSalesOrderRequest": {
        "type": "object",
        "properties": {
          "reason": {
            "type": "string",
            "example": "Customer cancelled requirement before plant receiving"
          }
        }
      },
      "CreateProductionPlanRequest": {
        "type": "object",
        "required": [
          "targetColour",
          "rows"
        ],
        "properties": {
          "planDate": {
            "type": "string",
            "format": "date",
            "example": "2026-09-20"
          },
          "targetColour": {
            "type": "string",
            "example": "NILTON4"
          },
          "planningBy": {
            "type": "string",
            "enum": [
              "CUSTOMER",
              "ITEM",
              "COLOUR"
            ],
            "example": "COLOUR"
          },
          "remarks": {
            "type": "string",
            "example": "Production planning for white batch"
          },
          "rows": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/CreateProductionPlanRowInput"
            }
          }
        }
      },
      "ProductionPlanHeader": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa99e1201ab34cd56ef8001"
          },
          "planDate": {
            "type": "string",
            "format": "date-time"
          },
          "targetColour": {
            "type": "string",
            "example": "NILTON4"
          },
          "planningBy": {
            "type": "string",
            "example": "COLOUR"
          },
          "remarks": {
            "type": "string"
          },
          "createdBy": {
            "type": "object"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "ProductionPlanRow": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa99e1201ab34cd56ef8002"
          },
          "plan": {
            "type": "string",
            "example": "6aa99e1201ab34cd56ef8001"
          },
          "challanId": {
            "type": "object",
            "description": "Live populated Challan reference"
          },
          "plannedQty": {
            "type": "number",
            "example": 250
          },
          "reservedQty": {
            "type": "number",
            "example": 250
          },
          "planDateRow": {
            "type": "string",
            "format": "date-time"
          },
          "priorityLevel": {
            "type": "string",
            "example": "NORMAL"
          },
          "approvedBy": {
            "type": "object"
          },
          "remarks": {
            "type": "string"
          },
          "approvalStatus": {
            "type": "string",
            "enum": [
              "PENDING",
              "APPROVED",
              "REJECTED"
            ],
            "example": "PENDING"
          },
          "unitSelection": {
            "type": "string",
            "example": "UNIT_1"
          },
          "machineSelection": {
            "type": "string",
            "example": "Booth Line 1"
          },
          "technicalParams": {
            "$ref": "#/components/schemas/TechnicalParams"
          },
          "technicalParamsDeviation": {
            "type": "object"
          },
          "qcParams": {
            "$ref": "#/components/schemas/QcParams"
          },
          "qcParamsDeviation": {
            "type": "object"
          },
          "routeStatus": {
            "type": "string",
            "enum": [
              "UNROUTED",
              "ROUTED_TO_BASKET_FILLING",
              "ROUTED_TO_CONVEYOR"
            ],
            "example": "UNROUTED"
          },
          "changeRequests": {
            "type": "array",
            "items": {
              "type": "object"
            }
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "UpdateProductionPlanRowRequest": {
        "type": "object",
        "properties": {
          "plannedQty": {
            "type": "number",
            "example": 300
          },
          "priorityLevel": {
            "type": "string",
            "enum": [
              "LOW",
              "NORMAL",
              "HIGH",
              "URGENT"
            ],
            "example": "HIGH"
          },
          "remarks": {
            "type": "string",
            "example": "Quantity increased by planner"
          },
          "planDateRow": {
            "type": "string",
            "format": "date",
            "example": "2026-09-21"
          },
          "unitSelection": {
            "type": "string",
            "enum": [
              "UNIT_1",
              "UNIT_2",
              "UNIT_3"
            ],
            "example": "UNIT_2"
          },
          "machineSelection": {
            "type": "string",
            "example": "Booth Line 2"
          }
        }
      },
      "RouteProductionPlanRowRequest": {
        "type": "object",
        "description": "Route row based on live Challan materialCategory (WITH_PRETREATMENT requires basketFillingId, WITHOUT_PRETREATMENT requires conveyorId)",
        "properties": {
          "basketFillingId": {
            "type": "string",
            "example": "BSK-00102",
            "description": "Used when WITH_PRETREATMENT"
          },
          "conveyorId": {
            "type": "string",
            "example": "LINE-1-04",
            "description": "Used when WITHOUT_PRETREATMENT"
          }
        }
      },
      "RequestChangeProductionPlanRowRequest": {
        "type": "object",
        "required": [
          "reason"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "example": "Customer revised powder curing parameters"
          },
          "changedFields": {
            "type": "object",
            "example": {
              "plannedQty": 280,
              "technicalParams": {
                "temperature": 210
              }
            }
          },
          "customerApprovedBy": {
            "type": "string",
            "example": "Mr. Rajesh Patel"
          },
          "attachment": {
            "type": "object",
            "properties": {
              "url": {
                "type": "string",
                "example": "https://cloudinary.com/proof.pdf"
              },
              "filename": {
                "type": "string",
                "example": "customer_approval.pdf"
              }
            }
          }
        }
      },
      "CreateLotRequest": {
        "type": "object",
        "required": [
          "targetColour",
          "planRowIds",
          "expectedCompletionDate"
        ],
        "properties": {
          "targetColour": {
            "type": "string",
            "description": "Target colour code for the grouped lot (e.g. RAL 9016, Glossy White)",
            "example": "RAL 9016"
          },
          "planRowIds": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Array of approved ProductionPlanRow ObjectIds to claim into this Lot",
            "example": [
              "660000000000000000000001",
              "660000000000000000000002"
            ]
          },
          "expectedCompletionDate": {
            "type": "string",
            "format": "date-time",
            "description": "Target date by which all material in this Lot should be dispatched",
            "example": "2026-09-30T18:00:00.000Z"
          },
          "remarks": {
            "type": "string",
            "description": "Optional operational remarks",
            "example": "High-priority facade profiles batch"
          }
        }
      },
      "LotDetail": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "660000000000000000000099"
          },
          "lotNumber": {
            "type": "string",
            "example": "LOT-20260921-0001"
          },
          "targetColour": {
            "type": "string",
            "example": "RAL 9016"
          },
          "plannedDate": {
            "type": "string",
            "format": "date-time"
          },
          "expectedCompletionDate": {
            "type": "string",
            "format": "date-time"
          },
          "status": {
            "type": "string",
            "enum": [
              "PLANNED",
              "RUNNING",
              "COMPLETED",
              "DELAYED",
              "CANCELLED"
            ],
            "example": "RUNNING"
          },
          "currentStage": {
            "type": "string",
            "enum": [
              "PLANNED",
              "BASKET_TROLLEY",
              "PRETREATMENT",
              "HEATING",
              "COATING",
              "OVEN",
              "PRODUCTION_QC",
              "PACKING",
              "DISPATCH"
            ],
            "example": "COATING"
          },
          "statusComputedAt": {
            "type": "string",
            "format": "date-time"
          },
          "totalPlannedQty": {
            "type": "number",
            "example": 250
          },
          "totalRows": {
            "type": "number",
            "example": 2
          },
          "remarks": {
            "type": "string",
            "example": "Urgent export order"
          },
          "customers": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "_id": {
                  "type": "string"
                },
                "customerName": {
                  "type": "string"
                },
                "customerCode": {
                  "type": "string"
                }
              }
            }
          },
          "memberRows": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/LotMemberRow"
            }
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "DashboardSummaryResponse": {
        "type": "object",
        "properties": {
          "success": {
            "type": "boolean",
            "example": true
          },
          "data": {
            "type": "object",
            "properties": {
              "runningLots": {
                "type": "number",
                "example": 5
              },
              "completedLots": {
                "type": "number",
                "example": 12
              },
              "delayedLots": {
                "type": "number",
                "example": 1
              },
              "plannedLots": {
                "type": "number",
                "example": 3
              },
              "cancelledLots": {
                "type": "number",
                "example": 0
              },
              "totalLots": {
                "type": "number",
                "example": 21
              },
              "onTimeRate": {
                "type": "number",
                "example": 95
              }
            }
          }
        }
      },
      "AddRowsToLotRequest": {
        "type": "object",
        "required": [
          "planRowIds"
        ],
        "properties": {
          "planRowIds": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Array of additional approved ProductionPlanRow ObjectIds to claim",
            "example": [
              "660000000000000000000003"
            ]
          }
        }
      },
      "ReleaseRowFromLotRequest": {
        "type": "object",
        "required": [
          "planRowId"
        ],
        "properties": {
          "planRowId": {
            "type": "string",
            "description": "ProductionPlanRow ObjectId to release from the Lot (only allowed if row has not started Basket Loading)",
            "example": "660000000000000000000001"
          }
        }
      },
      "CancelLotRequest": {
        "type": "object",
        "properties": {
          "reason": {
            "type": "string",
            "description": "Reason for cancelling the Lot",
            "example": "Client cancelled purchase order before production start"
          }
        }
      },
      "CreateMaterialReceivingRequest": {
        "type": "object",
        "required": [
          "challanNo",
          "challanDate",
          "customer",
          "items"
        ],
        "properties": {
          "challanNo": {
            "type": "string",
            "example": "CH-2026-9812"
          },
          "challanDate": {
            "type": "string",
            "format": "date",
            "example": "2026-09-16"
          },
          "challanNotes": {
            "type": "string",
            "example": "Delivered by client driver"
          },
          "customer": {
            "type": "string",
            "example": "6aa7d1340fdf7d458763d1be"
          },
          "salesOrderId": {
            "type": "string",
            "example": "6aaa35eb154298dc9b82d9ac",
            "description": "Optional linked Sales Order"
          },
          "receiverName": {
            "type": "string",
            "example": "Ramesh Patel (Gate Officer)"
          },
          "vehicleDetails": {
            "type": "string",
            "example": "GJ-01-AB-1234 (Tata 407)"
          },
          "expectedDeliveryDate": {
            "type": "string",
            "format": "date",
            "example": "2026-09-25"
          },
          "materialCategory": {
            "type": "string",
            "enum": [
              "WITH_PRETREATMENT",
              "WITHOUT_PRETREATMENT"
            ],
            "example": "WITH_PRETREATMENT"
          },
          "customerRequirementVerification": {
            "type": "string",
            "example": "Profiles inspected, mill finish good"
          },
          "remarks": {
            "type": "string",
            "example": "Initial intake completed"
          },
          "items": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/ReceivingItemInput"
            }
          }
        }
      },
      "MaterialReceiving": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa8e01234567890abcdef12"
          },
          "receivingNo": {
            "type": "string",
            "example": "MR-2026-0001"
          },
          "niltoneChallanNo": {
            "type": "string",
            "example": "MR-2026-0001",
            "description": "Internal Niltone Challan / Receiving sequence number"
          },
          "receivingDatetime": {
            "type": "string",
            "format": "date-time"
          },
          "receiverName": {
            "type": "string",
            "example": "Ramesh Patel"
          },
          "vehicleDetails": {
            "type": "string",
            "example": "GJ-01-AB-1234"
          },
          "challanNo": {
            "type": "string",
            "example": "CH-2026-9812"
          },
          "challanDate": {
            "type": "string",
            "format": "date-time"
          },
          "customer": {
            "type": "object"
          },
          "customerCode": {
            "type": "string",
            "example": "C-001"
          },
          "customerName": {
            "type": "string",
            "example": "Apex Windows & Facades"
          },
          "salesOrder": {
            "type": "object"
          },
          "materialCategory": {
            "type": "string",
            "enum": [
              "WITH_PRETREATMENT",
              "WITHOUT_PRETREATMENT"
            ]
          },
          "status": {
            "type": "string",
            "enum": [
              "DRAFT",
              "PENDING_VERIFICATION",
              "VERIFIED",
              "ACCEPTED",
              "PARTIALLY_ACCEPTED",
              "REJECTED",
              "CANCELLED"
            ],
            "example": "ACCEPTED"
          },
          "availableForPlanning": {
            "type": "boolean",
            "example": true
          },
          "items": {
            "type": "array",
            "items": {
              "type": "object"
            }
          },
          "finalizedBy": {
            "type": "object"
          },
          "finalizedAt": {
            "type": "string",
            "format": "date-time"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "UpdateMaterialReceivingHeaderRequest": {
        "type": "object",
        "properties": {
          "receiverName": {
            "type": "string",
            "example": "Suresh Shah"
          },
          "vehicleDetails": {
            "type": "string",
            "example": "GJ-01-XY-5678"
          },
          "challanNo": {
            "type": "string",
            "example": "CH-2026-9812-REV"
          },
          "challanDate": {
            "type": "string",
            "format": "date",
            "example": "2026-09-16"
          },
          "challanNotes": {
            "type": "string",
            "example": "Revised delivery note"
          },
          "expectedDeliveryDate": {
            "type": "string",
            "format": "date",
            "example": "2026-09-26"
          },
          "customerRequirementVerification": {
            "type": "string",
            "example": "Pre-check completed"
          },
          "remarks": {
            "type": "string",
            "example": "Header updated"
          }
        }
      },
      "AddMaterialReceivingItemsRequest": {
        "type": "object",
        "required": [
          "items"
        ],
        "properties": {
          "items": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/ReceivingItemInput"
            }
          }
        }
      },
      "VerifyEntryRequest": {
        "type": "object",
        "description": "Direct verification for entry or batch items. Hard validation: acceptedQty + rejectedQty strictly equals receivedQty.",
        "properties": {
          "receivedQty": {
            "type": "number",
            "example": 500,
            "description": "Total received quantity for single item / entry"
          },
          "acceptedQty": {
            "type": "number",
            "example": 480,
            "description": "Accepted quantity passed QC"
          },
          "rejectedQty": {
            "type": "number",
            "example": 20,
            "description": "Defective/rejected quantity"
          },
          "customerRequirementVerification": {
            "type": "string",
            "example": "Profiles inspected, mill finish good, dimensions verified"
          },
          "rejectionRecords": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "reason": {
                  "type": "string",
                  "example": "Bent sections and transit scratches"
                },
                "qty": {
                  "type": "number",
                  "example": 20
                },
                "actionTaken": {
                  "type": "string",
                  "enum": [
                    "RETURN",
                    "REWORK",
                    "HOLD"
                  ],
                  "example": "RETURN"
                },
                "remarks": {
                  "type": "string",
                  "example": "To be returned on same vehicle"
                }
              }
            }
          },
          "items": {
            "type": "array",
            "description": "Optional batch items verification",
            "items": {
              "type": "object",
              "properties": {
                "itemId": {
                  "type": "string",
                  "example": "6aa8e01234567890abcdef99"
                },
                "itemName": {
                  "type": "string",
                  "example": "Aluminium Extrusion Section 6063"
                },
                "receivedQty": {
                  "type": "number",
                  "example": 500
                },
                "acceptedQty": {
                  "type": "number",
                  "example": 480
                },
                "rejectedQty": {
                  "type": "number",
                  "example": 20
                }
              }
            }
          }
        }
      },
      "VerifyItemRequest": {
        "type": "object",
        "required": [
          "receivedQty",
          "acceptedQty",
          "rejectedQty"
        ],
        "description": "Hard validation: acceptedQty + rejectedQty must strictly equal receivedQty",
        "properties": {
          "receivedQty": {
            "type": "number",
            "example": 500
          },
          "acceptedQty": {
            "type": "number",
            "example": 480
          },
          "rejectedQty": {
            "type": "number",
            "example": 20
          }
        }
      },
      "LogRejectionRequest": {
        "type": "object",
        "required": [
          "reason",
          "qty",
          "actionTaken"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "example": "Bent sections and heavy scratches from transit"
          },
          "qty": {
            "type": "number",
            "example": 20
          },
          "actionTaken": {
            "type": "string",
            "enum": [
              "RETURN",
              "REWORK",
              "HOLD"
            ],
            "example": "RETURN"
          },
          "remarks": {
            "type": "string",
            "example": "To be returned on same vehicle"
          }
        }
      },
      "ClassifyMaterialCategoryRequest": {
        "type": "object",
        "required": [
          "materialCategory"
        ],
        "properties": {
          "materialCategory": {
            "type": "string",
            "enum": [
              "WITH_PRETREATMENT",
              "WITHOUT_PRETREATMENT"
            ],
            "example": "WITH_PRETREATMENT"
          }
        }
      },
      "UploadAttachmentsRequest": {
        "type": "object",
        "properties": {
          "materialImages": {
            "type": "array",
            "items": {
              "type": "string",
              "example": "https://images.unsplash.com/photo-1581092160607-ee22621dd758"
            }
          },
          "attachments": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "fileUrl": {
                  "type": "string",
                  "example": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
                },
                "fileType": {
                  "type": "string",
                  "example": "CHALLAN_SCAN"
                }
              }
            }
          }
        }
      },
      "CancelMaterialReceivingRequest": {
        "type": "object",
        "required": [
          "reason"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "example": "Entry created in error; wrong customer vehicle"
          }
        }
      },
      "PendingPlanRowItem": {
        "type": "object",
        "properties": {
          "planRowId": {
            "type": "string",
            "example": "672b14589d3a1234567890ab"
          },
          "challanId": {
            "type": "string",
            "example": "672b14589d3a123456789011"
          },
          "challanItemId": {
            "type": "string",
            "example": "672b14589d3a123456789022"
          },
          "challanItemDisplay": {
            "type": "string",
            "example": "JOB/27/08/2026 / 1 / CMT TWIN SASH OUTER 85MM X 45MM 3001 / 3660 MM / NILTON4"
          },
          "customerName": {
            "type": "string",
            "example": "OSTENTA"
          },
          "customerCode": {
            "type": "string",
            "example": "OST-001"
          },
          "customerId": {
            "type": "string",
            "example": "66ff9a12c8b7410294821a3e"
          },
          "item": {
            "type": "string",
            "example": "CMT TWIN SASH OUTER 85MM X 45MM 3001"
          },
          "niltoneColourCode": {
            "type": "string",
            "example": "NILTON4"
          },
          "plannedQty": {
            "type": "number",
            "example": 300
          },
          "allocatedPcs": {
            "type": "number",
            "example": 135
          },
          "remainingAllocatablePcs": {
            "type": "number",
            "example": 165
          },
          "challanWisePendingPcs": {
            "type": "number",
            "description": "Total pending pieces on this Challan yet to be loaded into baskets",
            "example": 340
          },
          "planDate": {
            "type": "string",
            "format": "date",
            "example": "2026-08-27"
          },
          "priorityLevel": {
            "type": "string",
            "example": "NORMAL"
          }
        }
      },
      "SmartSearchPlanRowItem": {
        "type": "object",
        "properties": {
          "planRowId": {
            "type": "string",
            "example": "672b14589d3a1234567890ab"
          },
          "challanId": {
            "type": "string",
            "example": "672b14589d3a123456789011"
          },
          "challanItemId": {
            "type": "string",
            "example": "672b14589d3a123456789022"
          },
          "challanItemDisplay": {
            "type": "string",
            "example": "JOB/27/08/2026 / 1 / CMT TWIN SASH OUTER 85MM X 45MM 3001 / 3660 MM / NILTON4"
          },
          "customerName": {
            "type": "string",
            "example": "OSTENTA"
          },
          "customerCode": {
            "type": "string",
            "example": "OST-001"
          },
          "customerId": {
            "type": "string",
            "example": "66ff9a12c8b7410294821a3e"
          },
          "item": {
            "type": "string",
            "example": "CMT TWIN SASH OUTER 85MM X 45MM 3001"
          },
          "remainingAllocatablePcs": {
            "type": "number",
            "example": 165
          },
          "challanWisePendingPcs": {
            "type": "number",
            "description": "Total pending pieces on this Challan yet to be loaded into baskets",
            "example": 340
          },
          "plannedQty": {
            "type": "number",
            "example": 300
          },
          "allocatedPcs": {
            "type": "number",
            "example": 135
          }
        }
      },
      "BasketTrolleyLoadResponse": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "example": "68aa0981ff30bca9102456aa"
          },
          "_id": {
            "type": "string",
            "example": "68aa0981ff30bca9102456aa"
          },
          "basketNo": {
            "type": "integer",
            "description": "Basket Number (e.g. 1, 2, 3)",
            "example": 1
          },
          "date": {
            "type": "string",
            "format": "date",
            "example": "2026-08-27T00:00:00.000Z"
          },
          "planRowId": {
            "type": "string",
            "example": "672b14589d3a1234567890ab"
          },
          "challanId": {
            "type": "string",
            "example": "672b14589d3a123456789011"
          },
          "challanItemId": {
            "type": "string",
            "example": "672b14589d3a123456789022"
          },
          "challanItemDisplay": {
            "type": "string",
            "example": "JOB/27/08/2026 / 217 / CMT TWIN SASH OUTER 85MM X 45MM 3001 / 3660 MM / NILTON4"
          },
          "customerName": {
            "type": "string",
            "example": "OSTENTA"
          },
          "customerCode": {
            "type": "string",
            "example": "OST-001"
          },
          "customerId": {
            "type": "string",
            "example": "66ff9a12c8b7410294821a3e"
          },
          "item": {
            "type": "string",
            "example": "CMT TWIN SASH OUTER 85MM X 45MM 3001"
          },
          "lineNo": {
            "type": "string",
            "example": "L2"
          },
          "toPlannedPcs": {
            "type": "number",
            "example": 165
          },
          "toProcessedPcs": {
            "type": "number",
            "example": 160
          },
          "pcs": {
            "type": "number",
            "description": "Read-only computed mirror of toProcessedPcs",
            "example": 160
          },
          "challanWisePendingPcs": {
            "type": "number",
            "description": "Total pending pieces on this Challan yet to be loaded into baskets",
            "example": 340
          },
          "challanMM": {
            "type": "number",
            "description": "Expected MM sourced live from Challan Item",
            "example": 3660
          },
          "mmMeasurement": {
            "type": "number",
            "example": 3655
          },
          "difference": {
            "type": "number",
            "description": "Server computed: mmMeasurement - challanMM",
            "example": -5
          },
          "fillerName": {
            "type": "string",
            "example": "Ramesh Patel"
          },
          "startTime": {
            "type": "string",
            "format": "date-time",
            "example": "2026-08-27T09:00:00.000Z"
          },
          "endTime": {
            "type": "string",
            "format": "date-time",
            "nullable": true,
            "example": null
          },
          "remarks": {
            "type": "string",
            "example": ""
          },
          "status": {
            "type": "string",
            "enum": [
              "IN_PROGRESS",
              "READY_FOR_PRETREATMENT",
              "CANCELLED"
            ],
            "example": "IN_PROGRESS"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "CreateBasketLoadRequest": {
        "type": "object",
        "required": [
          "planRowId",
          "lineNo",
          "toPlannedPcs"
        ],
        "properties": {
          "planRowId": {
            "type": "string",
            "description": "Selected ProductionPlanRow ID from Pending Queue or Smart Search (Sole identification input)",
            "example": "672b14589d3a1234567890ab"
          },
          "basketNo": {
            "type": "integer",
            "description": "Basket Number (e.g. 1, 2, 3). If omitted, automatically assigns next sequential number.",
            "example": 1
          },
          "lineNo": {
            "type": "string",
            "description": "Line Number assignment",
            "example": "L2"
          },
          "toPlannedPcs": {
            "type": "number",
            "description": "Reserved/target quantity to load (atomic-reserved against planRow.plannedQty)",
            "example": 165
          },
          "fillerName": {
            "type": "string",
            "description": "Name or identifier of the operator / filler",
            "example": "Ramesh Patel"
          },
          "date": {
            "type": "string",
            "format": "date",
            "description": "Loading date",
            "example": "2026-08-27"
          },
          "startTime": {
            "type": "string",
            "format": "date-time",
            "description": "Optional start time timestamp",
            "example": "2026-08-27T09:00:00.000Z"
          },
          "mmMeasurement": {
            "type": "number",
            "description": "Initial physical measurement in MM (Difference auto-computed)",
            "example": 3655
          },
          "remarks": {
            "type": "string",
            "description": "Operator remarks or special handling instructions",
            "example": "Standard trolley batch"
          }
        }
      },
      "UpdateProgressRequest": {
        "type": "object",
        "properties": {
          "toProcessedPcs": {
            "type": "number",
            "description": "Actual physically loaded pieces so far (Single source of truth)",
            "example": 160
          },
          "mmMeasurement": {
            "type": "number",
            "description": "Physical MM measurement (Difference recomputed against live challanMM)",
            "example": 3655
          },
          "remarks": {
            "type": "string",
            "description": "Progress update remarks",
            "example": "160 pieces stacked into trolley successfully"
          }
        }
      },
      "CompleteBasketRequest": {
        "type": "object",
        "properties": {
          "endTime": {
            "type": "string",
            "format": "date-time",
            "description": "Optional completion timestamp (defaults to current time)",
            "example": "2026-08-27T11:30:00.000Z"
          }
        }
      },
      "CancelBasketRequest": {
        "type": "object",
        "properties": {
          "reason": {
            "type": "string",
            "description": "Reason for cancelling the basket load",
            "example": "Physical defects noticed on profiles; batch rejected before pretreatment"
          }
        }
      },
      "BasketHistoryItem": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "672b14589d3a1234567890ff"
          },
          "basketLoadId": {
            "type": "string",
            "example": "68aa0981ff30bca9102456aa"
          },
          "action": {
            "type": "string",
            "enum": [
              "CREATED",
              "PROGRESS_UPDATED",
              "COMPLETED",
              "CANCELLED",
              "REALLOCATED"
            ],
            "example": "PROGRESS_UPDATED"
          },
          "previousValues": {
            "type": "object"
          },
          "newValues": {
            "type": "object"
          },
          "remarks": {
            "type": "string",
            "example": "Progress updated"
          },
          "performedByName": {
            "type": "string",
            "example": "Ramesh Patel"
          },
          "timestamp": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "CreatePretreatmentProcessRequest": {
        "type": "object",
        "required": [
          "basketId"
        ],
        "properties": {
          "basketId": {
            "type": "string",
            "description": "Module 9 BasketTrolleyLoad ObjectId (status must be READY_FOR_PRETREATMENT)",
            "example": "672b14589d3a1234567890ab"
          },
          "date": {
            "type": "string",
            "format": "date-time",
            "description": "Process start date (defaults to current date/time)",
            "example": "2026-09-17T09:00:00.000Z"
          },
          "operatorName": {
            "type": "string",
            "description": "Name of the operator starting the process / first tank",
            "example": "Ramesh Patel"
          },
          "remarks": {
            "type": "string",
            "description": "Optional initial remarks",
            "example": "Standard chemical load"
          }
        }
      },
      "StartTankStepRequest": {
        "type": "object",
        "properties": {
          "startTime": {
            "type": "string",
            "format": "date-time",
            "description": "Tank immersion start timestamp (defaults to current time)",
            "example": "2026-09-17T09:15:00.000Z"
          },
          "operatorName": {
            "type": "string",
            "description": "Operator in charge of this tank dip",
            "example": "Ramesh Patel"
          }
        }
      },
      "CompleteTankStepRequest": {
        "type": "object",
        "properties": {
          "completedTime": {
            "type": "string",
            "format": "date-time",
            "description": "Tank immersion completion timestamp (defaults to current time)",
            "example": "2026-09-17T09:30:00.000Z"
          },
          "chemicalParams": {
            "type": "object",
            "description": "Chemical & process parameters recorded for this tank",
            "properties": {
              "concentration": {
                "type": "string",
                "example": "4.5%"
              },
              "temperature": {
                "type": "number",
                "example": 60.5
              },
              "ph": {
                "type": "number",
                "example": 4.8
              },
              "dipTimeMinutes": {
                "type": "number",
                "example": 15
              },
              "other": {
                "type": "object"
              }
            }
          },
          "remark": {
            "type": "string",
            "description": "Observations, bath condition, or process remark",
            "example": "Optimal degreasing observed"
          }
        }
      },
      "SubmitQCRequest": {
        "type": "object",
        "required": [
          "status",
          "acceptedQty"
        ],
        "properties": {
          "status": {
            "type": "string",
            "enum": [
              "ACCEPTED",
              "REJECTED",
              "HOLD"
            ],
            "description": "QC Decision gate",
            "example": "ACCEPTED"
          },
          "acceptedQty": {
            "type": "number",
            "description": "Quantity of pieces meeting pretreatment standards",
            "example": 100
          },
          "rejectedQty": {
            "type": "number",
            "description": "Quantity of pieces rejected (requires qcImages)",
            "example": 0
          },
          "reworkQty": {
            "type": "number",
            "description": "Quantity of pieces earmarked for chemical rework / re-dip",
            "example": 0
          },
          "pendingQty": {
            "type": "number",
            "description": "Quantity of pieces held pending inspection",
            "example": 0
          },
          "qcImages": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Proof image URLs (mandatory if rejectedQty > 0)",
            "example": []
          },
          "qcParams": {
            "type": "object",
            "description": "QC Checklist parameters",
            "properties": {
              "thickness": {
                "type": "string",
                "example": "Uniform"
              },
              "mek": {
                "type": "string",
                "example": "Pass"
              },
              "gloss": {
                "type": "string",
                "example": "Clean surface"
              },
              "micron": {
                "type": "string",
                "example": "N/A"
              }
            }
          },
          "operatorRemarks": {
            "type": "string",
            "description": "QC Inspector feedback and remarks",
            "example": "Surface clean and free of grease/scale. Approved for Heating."
          }
        }
      },
      "RerouteQCRequest": {
        "type": "object",
        "required": [
          "routedTo"
        ],
        "properties": {
          "routedTo": {
            "type": "string",
            "enum": [
              "RAW_MATERIAL",
              "PRETREATMENT_RESTART"
            ],
            "description": "Rerouting destination for failed or rework material",
            "example": "PRETREATMENT_RESTART"
          },
          "remark": {
            "type": "string",
            "description": "Supervisor routing instructions and reason",
            "example": "Light oxidation spots noted; re-dip in Tank 3 Desmut required."
          }
        }
      },
      "CreateHeatingProcessRequest": {
        "type": "object",
        "required": [
          "basketId",
          "pretreatmentQCResultId"
        ],
        "properties": {
          "basketId": {
            "type": "string",
            "description": "Module 9 BasketTrolleyLoad ObjectId (Pretreatment QC must be ACCEPTED)",
            "example": "6aab936d507ee406f71a449c"
          },
          "pretreatmentQCResultId": {
            "type": "string",
            "description": "Module 11 PretreatmentQCResult ObjectId (status ACCEPTED)",
            "example": "6aabbe8fb4b5776da804ef5c"
          },
          "date": {
            "type": "string",
            "format": "date-time",
            "description": "Date of heating run",
            "example": "2026-09-17T10:30:00.000Z"
          },
          "operatorName": {
            "type": "string",
            "description": "Oven operator name",
            "example": "TARUN"
          },
          "remark": {
            "type": "string",
            "description": "Initial operational remarks",
            "example": "Batch cure at 180C for 10 min"
          }
        }
      },
      "StartHeatingRequest": {
        "type": "object",
        "properties": {
          "startTime": {
            "type": "string",
            "format": "date-time",
            "description": "Oven start timestamp (defaults to current time)",
            "example": "2026-09-17T10:30:00.000Z"
          },
          "operatorName": {
            "type": "string",
            "description": "Operator starting the oven run",
            "example": "TARUN"
          }
        }
      },
      "CompleteHeatingRequest": {
        "type": "object",
        "required": [
          "actualOvenTemp"
        ],
        "properties": {
          "actualOvenTemp": {
            "type": "number",
            "description": "Actual measured Oven Temperature in Celsius (Oven Temp per PDF)",
            "example": 182
          },
          "completedTime": {
            "type": "string",
            "format": "date-time",
            "description": "Oven completion timestamp (defaults to current time)",
            "example": "2026-09-17T10:41:00.000Z"
          },
          "remark": {
            "type": "string",
            "description": "Observation or process remarks",
            "example": "Stable heating curve maintained"
          }
        }
      },
      "SubmitHeatingQCRequest": {
        "type": "object",
        "required": [
          "status",
          "acceptedQty"
        ],
        "properties": {
          "status": {
            "type": "string",
            "enum": [
              "ACCEPTED",
              "REJECTED",
              "HOLD"
            ],
            "description": "Heating QC Decision",
            "example": "ACCEPTED"
          },
          "acceptedQty": {
            "type": "number",
            "description": "Pieces meeting heating and cure standards",
            "example": 18
          },
          "rejectedQty": {
            "type": "number",
            "description": "Pieces rejected due to under/over-curing or thermal defects",
            "example": 0
          },
          "reworkQty": {
            "type": "number",
            "description": "Pieces needing reheat or reprocessing",
            "example": 0
          },
          "pendingQty": {
            "type": "number",
            "description": "Pieces pending inspection",
            "example": 0
          },
          "operatorRemarks": {
            "type": "string",
            "description": "QC Inspector feedback and remarks",
            "example": "Surface dry-off and cure completed within thermal tolerances. Approved for Segregation."
          }
        }
      },
      "RerouteHeatingQCRequest": {
        "type": "object",
        "required": [
          "routedTo"
        ],
        "properties": {
          "routedTo": {
            "type": "string",
            "enum": [
              "RAW_MATERIAL",
              "PRETREATMENT_RESTART",
              "HEATING_RESTART"
            ],
            "description": "Destination stage for rejected or rework material",
            "example": "HEATING_RESTART"
          },
          "remark": {
            "type": "string",
            "description": "Supervisor rerouting instructions",
            "example": "Under-cured pieces to be re-run in oven at 180C for 5 mins."
          }
        }
      },
      "CreateCoatingRunRequest": {
        "type": "object",
        "required": [
          "segregationBatchId",
          "unit",
          "totalPcsLoaded"
        ],
        "properties": {
          "segregationBatchId": {
            "type": "string",
            "description": "Module 8 SegregationBatch ObjectId (status READY_FOR_COATING or IN_COATING)",
            "example": "6aabc98852db883eb4d895f0"
          },
          "date": {
            "type": "string",
            "format": "date-time",
            "description": "Run date timestamp",
            "example": "2026-09-17T11:30:00.000Z"
          },
          "unit": {
            "type": "string",
            "enum": [
              "UNIT_1",
              "UNIT_2",
              "UNIT_3"
            ],
            "description": "Production Unit",
            "example": "UNIT_1"
          },
          "machineType": {
            "type": "string",
            "enum": [
              "AUTOMATIC",
              "MANUAL"
            ],
            "default": "AUTOMATIC",
            "description": "Booth Machine Type",
            "example": "AUTOMATIC"
          },
          "lineNo": {
            "type": "string",
            "default": "1",
            "description": "Coating Line Number",
            "example": "1"
          },
          "operatorName": {
            "type": "string",
            "description": "Conveyor Loading Operator Name",
            "example": "TARUN"
          },
          "boothOperatorName": {
            "type": "string",
            "description": "Spray Booth Operator Name",
            "example": "RAVI"
          },
          "totalPcsLoaded": {
            "type": "number",
            "description": "Pieces loaded from the segregation batch into this run",
            "example": 18
          },
          "powderColour": {
            "type": "string",
            "description": "Powder colour / shade code",
            "example": "RAL 9016 Pure White"
          },
          "challanNo": {
            "type": "string",
            "description": "Challan Number (optional, auto-inherited from SegregationBatch if not specified)",
            "example": "CH-2026-901"
          },
          "item": {
            "type": "string",
            "description": "Item name / description (optional, auto-inherited from SegregationBatch if not specified)",
            "example": "Window Outer Frame 50mm"
          },
          "challanItemDisplay": {
            "type": "string",
            "description": "Challan & Item display string (e.g., \"JWOI-291 / 256 | 10037-ALU.WICKER BASKET SIDE PROFILE... | 3962.4 MM | NILTON51\"). Auto-inherited from SegregationBatch if omitted.",
            "example": "JWOI-291 / 256 | 10037-ALU.WICKER BASKET SIDE PROFILE (DIE.NO.8070) 13FT [DARK BROWN] | 3962.4 MM | NILTON51"
          },
          "remarks": {
            "type": "string",
            "description": "Initial operational notes",
            "example": "Loaded batch 18 pcs on Automatic line 1"
          }
        }
      },
      "UpdateTechnicalParamsRequest": {
        "type": "object",
        "properties": {
          "totalPowderNeeded": {
            "type": "number",
            "example": 12.5
          },
          "airSpeed": {
            "type": "number",
            "example": 4.5
          },
          "gunSpeed": {
            "type": "number",
            "example": 2.8
          },
          "powderSpeed": {
            "type": "number",
            "example": 3.2
          },
          "conveyorSpeed": {
            "type": "number",
            "example": 1.8
          },
          "temperature": {
            "type": "number",
            "example": 190
          },
          "holdTime": {
            "type": "number",
            "example": 12
          },
          "totalGuns": {
            "type": "number",
            "example": 8
          },
          "gunsHeightMin": {
            "type": "number",
            "example": 120
          },
          "gunsHeightMax": {
            "type": "number",
            "example": 850
          },
          "reason": {
            "type": "string",
            "description": "Reason for technical parameter adjustment away from baseline",
            "example": "Increased temperature to 190C due to high ambient humidity"
          }
        }
      },
      "ApproveParametersRequest": {
        "type": "object",
        "properties": {
          "approvedByName": {
            "type": "string",
            "description": "Supervisor / Manager / QA Lead approving parameter deviations",
            "example": "Krisha Buha (Plant Supervisor)"
          }
        }
      },
      "ConfirmColourRequest": {
        "type": "object",
        "properties": {
          "powderColour": {
            "type": "string",
            "description": "Confirmed powder shade code",
            "example": "RAL 9016 Pure White"
          },
          "colourConfirmedBy": {
            "type": "string",
            "description": "Person confirming shade matches master standard",
            "example": "RAVI (Booth Specialist)"
          }
        }
      },
      "QCChecklistRequest": {
        "type": "object",
        "properties": {
          "shadeAsPerMasterPlan": {
            "type": "boolean",
            "example": true
          },
          "colourEven": {
            "type": "boolean",
            "example": true
          },
          "thickness": {
            "type": "object",
            "properties": {
              "expected": {
                "type": "number",
                "example": 65
              },
              "actual": {
                "type": "number",
                "example": 68
              }
            }
          },
          "mek": {
            "type": "object",
            "properties": {
              "expected": {
                "type": "string",
                "example": "Pass"
              },
              "actual": {
                "type": "string",
                "example": "Pass"
              }
            }
          },
          "gloss": {
            "type": "object",
            "properties": {
              "expected": {
                "type": "number",
                "example": 80
              },
              "actual": {
                "type": "number",
                "example": 82
              }
            }
          },
          "micron": {
            "type": "object",
            "properties": {
              "expected": {
                "type": "number",
                "example": 70
              },
              "actual": {
                "type": "number",
                "example": 72
              }
            }
          },
          "qcStatus": {
            "type": "string",
            "enum": [
              "PASS",
              "FAIL",
              "PARTIAL"
            ],
            "example": "PASS"
          }
        }
      },
      "RecordQuantitiesRequest": {
        "type": "object",
        "required": [
          "acceptedQty",
          "rejectedQty",
          "reworkQty",
          "holdQty"
        ],
        "properties": {
          "acceptedQty": {
            "type": "number",
            "description": "Passed pieces eligible for downstream approval and Packing",
            "example": 18
          },
          "rejectedQty": {
            "type": "number",
            "description": "Failed pieces (Mandatory images required if > 0)",
            "example": 2
          },
          "reworkQty": {
            "type": "number",
            "description": "Pieces requiring rework rather than total scrap",
            "example": 0
          },
          "holdQty": {
            "type": "number",
            "description": "Pieces held pending further decision or customer review",
            "example": 0
          },
          "qcImages": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Proof photo URLs for non-conforming pieces (Mandatory if rejectedQty > 0)",
            "example": [
              "https://res.cloudinary.com/demo/image/upload/qc-reject-scratch.jpg"
            ]
          },
          "operatorRemarks": {
            "type": "string",
            "example": "2 pieces rejected due to surface particle inclusions"
          }
        }
      },
      "CompleteCoatingRunRequest": {
        "type": "object",
        "required": [
          "nextStep"
        ],
        "properties": {
          "nextStep": {
            "type": "string",
            "enum": [
              "OVEN",
              "PACKING",
              "REWORK"
            ],
            "description": "Next stage routing. Triggers ovenService.notifyReady() or packingService.notifyReady().",
            "example": "OVEN"
          },
          "packingDropdown": {
            "type": "string",
            "description": "Optional packing destination or instructions",
            "example": "Standard Wooden Box Packing"
          },
          "remarks": {
            "type": "string",
            "description": "Final run remarks",
            "example": "Coating cured with uniform 70 micron coat. Dispatched to Oven line."
          }
        }
      },
      "CreateOvenRunRequest": {
        "type": "object",
        "required": [
          "coatingRunId",
          "pcsLoaded"
        ],
        "properties": {
          "coatingRunId": {
            "type": "string",
            "description": "Module 13 CoatingRun ObjectId (status COMPLETED, nextStep OVEN)",
            "example": "6aacc541b345b6b244e2c08c"
          },
          "pcsLoaded": {
            "type": "number",
            "description": "Pieces loaded into the oven (Atomic reservation checked against remaining finalApproveQty)",
            "example": 10
          },
          "date": {
            "type": "string",
            "format": "date-time",
            "description": "Run date timestamp",
            "example": "2026-09-18T10:00:00.000Z"
          },
          "startTime": {
            "type": "string",
            "format": "date-time",
            "description": "Oven heating start timestamp",
            "example": "2026-09-18T10:15:00.000Z"
          },
          "operatorName": {
            "type": "string",
            "description": "Oven Operator Name",
            "example": "RAMESH (Oven Specialist)"
          },
          "remarks": {
            "type": "string",
            "description": "Initial curing operational notes",
            "example": "Batch loaded into Oven Chamber 1"
          }
        }
      },
      "UpdateOvenConfigRequest": {
        "type": "object",
        "properties": {
          "ovenDeviationRequiresApproval": {
            "type": "boolean",
            "description": "Whether parameter deviations block completion without supervisor sign-off",
            "example": false
          },
          "ovenTemperatureTolerance": {
            "type": "number",
            "description": "Allowed temperature deviation tolerance in °C (default: 5)",
            "example": 5
          },
          "ovenDurationTolerance": {
            "type": "number",
            "description": "Allowed curing duration deviation tolerance in minutes (default: 2)",
            "example": 2
          }
        }
      },
      "CompleteOvenRunRequest": {
        "type": "object",
        "required": [
          "actualTemperature"
        ],
        "properties": {
          "actualTemperature": {
            "type": "number",
            "description": "Actual temperature reached in oven (°C)",
            "example": 185
          },
          "endTime": {
            "type": "string",
            "format": "date-time",
            "description": "Oven heating completion timestamp",
            "example": "2026-09-18T10:27:00.000Z"
          },
          "qcStatus": {
            "type": "string",
            "enum": [
              "PENDING",
              "OK",
              "ISSUE"
            ],
            "description": "Lightweight operator-level visual check of cured coat",
            "example": "OK"
          },
          "approvedByName": {
            "type": "string",
            "description": "Supervisor name approving parameter deviation (if config-enabled)",
            "example": "Supervisor Krisha Buha"
          },
          "remarks": {
            "type": "string",
            "description": "Final curing observations",
            "example": "Even cure achieved, gloss verified visually."
          }
        }
      },
      "CancelOvenRunRequest": {
        "type": "object",
        "properties": {
          "reason": {
            "type": "string",
            "description": "Reason for cancelling the oven run",
            "example": "Oven power trip before temperature reached"
          }
        }
      },
      "CreateQCResultRequest": {
        "type": "object",
        "required": [
          "sourceRef"
        ],
        "properties": {
          "qcStage": {
            "type": "string",
            "enum": [
              "COATING_OVEN",
              "FINAL"
            ],
            "default": "COATING_OVEN",
            "description": "Production stage checkpoint",
            "example": "COATING_OVEN"
          },
          "sourceRef": {
            "type": "object",
            "properties": {
              "ovenRunId": {
                "type": "string",
                "description": "Module 14 OvenRun ObjectId (status COMPLETED)",
                "example": "6aaccf70cce032127fe07ede"
              },
              "packingRef": {
                "type": "string",
                "description": "Bundle / packing reference (for FINAL stage)",
                "example": ""
              }
            }
          },
          "customerApprovalRequired": {
            "type": "boolean",
            "description": "Whether customer sign-off is required before final approval",
            "example": false
          },
          "checklistResponses": {
            "type": "array",
            "description": "Responses evaluated against active master checklist items",
            "items": {
              "type": "object",
              "required": [
                "parameterKey",
                "passed"
              ],
              "properties": {
                "parameterKey": {
                  "type": "string",
                  "example": "thickness"
                },
                "expected": {
                  "type": "string",
                  "example": "65"
                },
                "actual": {
                  "type": "string",
                  "example": "68"
                },
                "passed": {
                  "type": "boolean",
                  "example": true
                }
              }
            }
          },
          "operatorRemarks": {
            "type": "string",
            "description": "Inspector observations",
            "example": "Smooth coat, gloss within specification"
          }
        }
      },
      "InternalApprovalRequest": {
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "approvedBy": {
            "type": "string",
            "description": "QA Lead / Production Manager name",
            "example": "Krisha Buha (QA Lead)"
          },
          "status": {
            "type": "string",
            "enum": [
              "APPROVED",
              "REJECTED"
            ],
            "example": "APPROVED"
          },
          "remarks": {
            "type": "string",
            "example": "Verified thickness and curing, coat approved for Packing."
          }
        }
      },
      "CustomerApprovalRequest": {
        "type": "object",
        "required": [
          "status"
        ],
        "properties": {
          "approvedByName": {
            "type": "string",
            "description": "Customer or Sales Representative name",
            "example": "Ankit Sharma (Client Rep)"
          },
          "status": {
            "type": "string",
            "enum": [
              "APPROVED",
              "REJECTED"
            ],
            "example": "APPROVED"
          },
          "remarks": {
            "type": "string",
            "example": "Customer inspected sample coupon and approved shade."
          }
        }
      },
      "RerouteRequest": {
        "type": "object",
        "required": [
          "routedTo"
        ],
        "properties": {
          "routedTo": {
            "type": "string",
            "enum": [
              "RAW_MATERIAL",
              "PRETREATMENT_RESTART",
              "HEATING_RESTART",
              "COATING_RESTART"
            ],
            "description": "Rework destination for rejected or rework pieces",
            "example": "COATING_RESTART"
          },
          "remark": {
            "type": "string",
            "example": "Reprocessing through coating booth line 2"
          }
        }
      },
      "HoldResolveRequest": {
        "type": "object",
        "required": [
          "reclassifyTo",
          "qty"
        ],
        "properties": {
          "reclassifyTo": {
            "type": "string",
            "enum": [
              "ACCEPTED",
              "REJECTED",
              "REWORK"
            ],
            "description": "Target bucket to reclassify held pieces into",
            "example": "ACCEPTED"
          },
          "qty": {
            "type": "number",
            "description": "Number of pieces to move out of holdQty",
            "example": 2
          },
          "qcImages": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Images required if reclassifying into REJECTED"
          },
          "remark": {
            "type": "string",
            "example": "Customer agreed to accept with concession"
          }
        }
      },
      "CreatePackingBatchRequest": {
        "type": "object",
        "required": [
          "qcResultId"
        ],
        "properties": {
          "qcResultId": {
            "type": "string",
            "description": "Module 15 ProductionQCResult ObjectId (COATING_OVEN stage with finalQCApproval = APPROVED)",
            "example": "6aaccf70cce032127fe07ede"
          },
          "defaultBundleSize": {
            "type": "number",
            "description": "Target standard pieces per bundle (used for odd pcs calculation)",
            "default": 10,
            "example": 10
          },
          "remarks": {
            "type": "string",
            "example": "Initial batch setup for architectural transoms"
          }
        }
      },
      "CreatePackingBundleRequest": {
        "type": "object",
        "required": [
          "packingBatchId",
          "packingType",
          "piecesPerBundle"
        ],
        "properties": {
          "packingBatchId": {
            "type": "string",
            "description": "PackingBatch ObjectId",
            "example": "6aaccf70cce032127fe07ede"
          },
          "bundleNumber": {
            "type": "string",
            "description": "Optional custom bundle number (auto-generated if omitted)",
            "example": "BDL-20260918-0001"
          },
          "date": {
            "type": "string",
            "format": "date-time",
            "description": "Packing date",
            "example": "2026-09-18T10:00:00.000Z"
          },
          "packingType": {
            "type": "string",
            "description": "PackingTypeMaster ObjectId",
            "example": "6aaccf70cce032127fe07e01"
          },
          "customisationDetails": {
            "type": "string",
            "description": "Special instructions (accepted ONLY if packingType.isCustomisable = true)",
            "example": "Double bubble corners with edge guards"
          },
          "piecesPerBundle": {
            "type": "number",
            "description": "Target quantity to pack (atomically reserved against batch)",
            "example": 10
          },
          "operator": {
            "type": "string",
            "description": "User ObjectId of the Packing Operator",
            "example": "6aaccf70cce032127fe07e99"
          },
          "operatorName": {
            "type": "string",
            "description": "Name of the Packing Operator",
            "example": "Vikram (Packing Op)"
          },
          "remarks": {
            "type": "string",
            "example": "First bundle of batch"
          }
        }
      },
      "UpdateBundleProgressRequest": {
        "type": "object",
        "required": [
          "totalPcsPacked"
        ],
        "properties": {
          "totalPcsPacked": {
            "type": "number",
            "description": "Actual physical count of pieces packed so far (<= piecesPerBundle)",
            "example": 8
          },
          "remarks": {
            "type": "string",
            "example": "8 pcs packed, remaining 2 pcs being wrapped"
          }
        }
      },
      "CancelBundleRequest": {
        "type": "object",
        "properties": {
          "reason": {
            "type": "string",
            "description": "Reason for cancellation",
            "example": "Packaging carton torn during strapping, material released for re-pack"
          }
        }
      },
      "InspectBundleRequest": {
        "type": "object",
        "required": [
          "inspectionStatus"
        ],
        "properties": {
          "inspectionStatus": {
            "type": "string",
            "enum": [
              "PASS",
              "FAIL"
            ],
            "description": "Inspector quality decision",
            "example": "PASS"
          },
          "inspectorName": {
            "type": "string",
            "description": "Inspector Name (segregation of duties from Operator)",
            "example": "Sunil (Packing QC Lead)"
          },
          "remarks": {
            "type": "string",
            "example": "Wrapping uniform and secure. All edge guards properly taped."
          }
        }
      },
      "CreateStickerQRInput": {
        "type": "object",
        "required": [
          "bundleId"
        ],
        "properties": {
          "bundleId": {
            "type": "string",
            "description": "ID of the inspected PackingBundle (inspectionStatus must be PASS)",
            "example": "6aacffb2598b46b333c6b7c3"
          }
        }
      },
      "SystemConfigInput": {
        "type": "object",
        "properties": {
          "lookupAccessMode": {
            "type": "string",
            "enum": [
              "INTERNAL_ONLY",
              "PUBLIC_READ_ONLY"
            ],
            "example": "PUBLIC_READ_ONLY"
          },
          "appDomain": {
            "type": "string",
            "example": "http://localhost:5000"
          }
        }
      },
      "ReprintInput": {
        "type": "object",
        "required": [
          "reason"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "description": "Explanation for reprinting the identical label",
            "example": "Physical label torn during bundle staging"
          }
        }
      },
      "RegenerateInput": {
        "type": "object",
        "required": [
          "reason"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "description": "Explanation for refreshing print snapshot from live chain (Elevated permission)",
            "example": "Correction of Sales Order number after amendment"
          }
        }
      },
      "CreateDispatchLoadRequest": {
        "type": "object",
        "required": [
          "vehicleDetails"
        ],
        "properties": {
          "date": {
            "type": "string",
            "format": "date-time",
            "example": "2026-09-19T10:30:00.000Z"
          },
          "vehicleDetails": {
            "$ref": "#/components/schemas/VehicleDetails"
          },
          "driverDetails": {
            "$ref": "#/components/schemas/DriverDetails"
          },
          "transportDetails": {
            "$ref": "#/components/schemas/TransportDetails"
          },
          "deliveryChallanNumber": {
            "type": "string",
            "example": "DC-2026-0045"
          },
          "remarks": {
            "type": "string",
            "example": "Scheduled morning shipment for Acme Corp"
          }
        }
      },
      "DispatchLoad": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aacf9001234567890abcdef"
          },
          "loadNumber": {
            "type": "string",
            "example": "LOAD-20260919-0001"
          },
          "date": {
            "type": "string",
            "format": "date-time"
          },
          "vehicleDetails": {
            "$ref": "#/components/schemas/VehicleDetails"
          },
          "driverDetails": {
            "$ref": "#/components/schemas/DriverDetails"
          },
          "transportDetails": {
            "$ref": "#/components/schemas/TransportDetails"
          },
          "deliveryChallanNumber": {
            "type": "string",
            "example": "DC-2026-0045"
          },
          "weight": {
            "type": "number",
            "example": 1250
          },
          "dispatchImages": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "remarks": {
            "type": "string",
            "example": "Shipment dispatched"
          },
          "loadingStatus": {
            "type": "string",
            "enum": [
              "PENDING",
              "IN_PROGRESS",
              "LOADED",
              "DISPATCHED",
              "CANCELLED"
            ],
            "example": "PENDING"
          },
          "history": {
            "type": "array",
            "items": {
              "type": "object"
            }
          },
          "totalItems": {
            "type": "number",
            "example": 2
          },
          "totalBundles": {
            "type": "number",
            "example": 8
          },
          "totalDispatchQuantity": {
            "type": "number",
            "example": 450
          },
          "totalMmReadyForDispatch": {
            "type": "number",
            "description": "Sum of (Pcs * Per Pcs MM) for all load items",
            "example": 900000
          },
          "totalMmReadyForBilling": {
            "type": "number",
            "description": "Sum of MM ready for billing",
            "example": 900000
          },
          "items": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/DispatchLoadItem"
            }
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "AddItemToLoadRequest": {
        "type": "object",
        "required": [
          "challanId",
          "bundleIds"
        ],
        "properties": {
          "challanId": {
            "type": "string",
            "description": "Module 10 Inbound Delivery Challan ObjectId",
            "example": "6aaccf70cce032127fe07e01"
          },
          "bundleIds": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Array of PackingBundle ObjectIds to atomically claim",
            "example": [
              "6aaccf70cce032127fe07e11",
              "6aaccf70cce032127fe07e12"
            ]
          },
          "weight": {
            "type": "number",
            "description": "Optional line weight in kg",
            "example": 450.5
          }
        }
      },
      "DispatchLoadItem": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aacf9001234567890abcde1"
          },
          "dispatchLoadId": {
            "type": "string",
            "example": "6aacf9001234567890abcdef"
          },
          "challanId": {
            "type": "string",
            "example": "6aaccf70cce032127fe07e01"
          },
          "challanAndItem": {
            "type": "string",
            "description": "Challan No & Item Name",
            "example": "DC-2026-001 | Aluminum Section 25x25"
          },
          "customerCode": {
            "type": "string",
            "description": "Customer Code",
            "example": "CUST-009"
          },
          "customerName": {
            "type": "string",
            "description": "Customer Company Name",
            "example": "Apex Windows & Facades Pvt Ltd"
          },
          "size": {
            "type": "number",
            "description": "Material length / size in MM",
            "example": 2000
          },
          "perPcsMm": {
            "type": "number",
            "description": "Per Pcs Length in MM",
            "example": 2000
          },
          "totalMmReadyForDispatch": {
            "type": "number",
            "description": "Dispatch Quantity (Pcs) * Per Pcs MM",
            "example": 500000
          },
          "totalPcsQcApproved": {
            "type": "number",
            "description": "QC Passed Pcs from Module 15 Final QC",
            "example": 300
          },
          "totalPcsQcRejected": {
            "type": "number",
            "description": "QC Rejected Pcs from Module 15 Final QC",
            "example": 10
          },
          "grandTotalPcs": {
            "type": "number",
            "description": "Total batch pieces under QC inspection",
            "example": 310
          },
          "totalMmReadyForBilling": {
            "type": "number",
            "description": "MM ready for billing (Dispatch Quantity * Per Pcs MM)",
            "example": 500000
          },
          "sendToBilling": {
            "type": "boolean",
            "description": "Flag signaling item ready for Module 28 Billing",
            "example": true
          },
          "billingStatus": {
            "type": "string",
            "enum": [
              "PENDING",
              "INVOICED"
            ],
            "description": "Module 28 billing status",
            "example": "PENDING"
          },
          "bundleIds": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "dispatchQuantity": {
            "type": "number",
            "description": "Server computed sum of claimed bundles pieces",
            "example": 250
          },
          "weight": {
            "type": "number",
            "example": 450.5
          },
          "readyForBilling": {
            "type": "boolean",
            "example": true
          },
          "invoiceReference": {
            "type": "string",
            "example": null
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "UpdateItemBundlesRequest": {
        "type": "object",
        "properties": {
          "bundleIds": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Updated list of claimed bundle ObjectIds (releases removed, claims new)",
            "example": [
              "6aaccf70cce032127fe07e11"
            ]
          },
          "weight": {
            "type": "number",
            "example": 225
          }
        }
      },
      "CompleteLoadingRequest": {
        "type": "object",
        "properties": {
          "deliveryChallanNumber": {
            "type": "string",
            "example": "DC-2026-0045"
          },
          "weight": {
            "type": "number",
            "example": 1250
          },
          "dispatchImages": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "https://res.cloudinary.com/niltone/image/upload/v1/dispatch/loaded_truck_1.jpg"
            ]
          },
          "remarks": {
            "type": "string",
            "example": "Vehicle fully loaded, strapped, and inspected."
          }
        }
      },
      "CancelLoadRequest": {
        "type": "object",
        "required": [
          "reason"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "example": "Customer requested delivery date postponement."
          }
        }
      },
      "CreateDraftInvoiceRequest": {
        "type": "object",
        "required": [
          "dispatchLoadItemIds"
        ],
        "properties": {
          "dispatchLoadItemIds": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Array of DispatchLoadItem ObjectIds to atomically claim and invoice",
            "example": [
              "6aae30c2a10ec17c11eafed5"
            ]
          },
          "customerId": {
            "type": "string",
            "description": "Optional Customer ObjectId override (auto-resolved from dispatch lines if omitted)",
            "example": "6aa7d1340fdf7d458763d1be"
          },
          "gstRate": {
            "type": "number",
            "description": "GST tax rate percentage (default: 18)",
            "example": 18
          },
          "discount": {
            "type": "number",
            "description": "Discount amount in INR",
            "example": 250
          },
          "paymentTerms": {
            "type": "string",
            "description": "Payment credit terms",
            "example": "Net 30 Days"
          },
          "dueDate": {
            "type": "string",
            "format": "date-time",
            "description": "Payment due date",
            "example": "2026-10-19T10:00:00.000Z"
          },
          "lineRates": {
            "type": "object",
            "description": "Optional per-line rate overrides keyed by dispatchLoadItemId",
            "example": {
              "6aae30c2a10ec17c11eafed5": 45
            }
          }
        }
      },
      "BillingInvoice": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aae3198a10ec17c11eafee0"
          },
          "invoiceNumber": {
            "type": "string",
            "example": "INV-20260919-0001"
          },
          "customerId": {
            "type": "string",
            "example": "6aaa61e8e887094d74cdabe3"
          },
          "dispatchLoadItemIds": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "subtotal": {
            "type": "number",
            "example": 11250
          },
          "gstRate": {
            "type": "number",
            "example": 18
          },
          "gstAmount": {
            "type": "number",
            "example": 2025
          },
          "discount": {
            "type": "number",
            "example": 0
          },
          "totalAmount": {
            "type": "number",
            "example": 13275
          },
          "outstandingBalance": {
            "type": "number",
            "example": 13275
          },
          "invoiceStatus": {
            "type": "string",
            "enum": [
              "DRAFT",
              "ISSUED",
              "PARTIALLY_PAID",
              "PAID",
              "OVERDUE",
              "CANCELLED"
            ],
            "example": "ISSUED"
          },
          "paymentTerms": {
            "type": "string",
            "example": "Net 30 Days"
          },
          "dueDate": {
            "type": "string",
            "format": "date-time"
          },
          "invoiceSnapshot": {
            "$ref": "#/components/schemas/InvoiceSnapshot"
          },
          "issuedAt": {
            "type": "string",
            "format": "date-time"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "CancelInvoiceRequest": {
        "type": "object",
        "required": [
          "reason"
        ],
        "properties": {
          "reason": {
            "type": "string",
            "description": "Reason for cancelling draft invoice (releases claimed dispatch lines)",
            "example": "Commercial terms renegotiated before issuance"
          }
        }
      },
      "RecordPaymentRequest": {
        "type": "object",
        "required": [
          "customerId",
          "paymentMode",
          "amount"
        ],
        "properties": {
          "customerId": {
            "type": "string",
            "description": "Customer ObjectId",
            "example": "6aaa61e8e887094d74cdabe3"
          },
          "salesOrderId": {
            "type": "string",
            "description": "Optional Sales Order ObjectId for advance payment linkage",
            "example": "6aab217d46fe1ef3888d9001"
          },
          "paymentMode": {
            "type": "string",
            "enum": [
              "CASH",
              "CHEQUE",
              "UPI",
              "BANK_TRANSFER"
            ],
            "description": "Payment instrument",
            "example": "BANK_TRANSFER"
          },
          "amount": {
            "type": "number",
            "description": "Total payment amount in INR",
            "example": 150000
          },
          "paymentDate": {
            "type": "string",
            "format": "date-time",
            "example": "2026-09-19T12:00:00.000Z"
          },
          "modeDetails": {
            "type": "object",
            "properties": {
              "chequeNumber": {
                "type": "string",
                "example": "CHQ-889123"
              },
              "bankName": {
                "type": "string",
                "example": "HDFC Bank Ltd"
              },
              "chequeDate": {
                "type": "string",
                "format": "date",
                "example": "2026-09-19"
              },
              "transactionId": {
                "type": "string",
                "example": "UPI-20260919-7712"
              },
              "utrNumber": {
                "type": "string",
                "example": "HDFCR52026091900123"
              }
            }
          },
          "receiptUpload": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "https://res.cloudinary.com/niltone/image/upload/v1/receipts/rec_01.pdf"
            ]
          },
          "paymentImages": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "https://res.cloudinary.com/niltone/image/upload/v1/receipts/cheque_photo_01.jpg"
            ]
          },
          "remarks": {
            "type": "string",
            "example": "Advance payment received against Order #SO-2026-001"
          }
        }
      },
      "Payment": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aae3254a10ec17c11eafeea"
          },
          "paymentNumber": {
            "type": "string",
            "example": "PAY-20260919-0001"
          },
          "customerId": {
            "type": "string",
            "example": "6aaa61e8e887094d74cdabe3"
          },
          "salesOrderId": {
            "type": "string",
            "example": "6aab217d46fe1ef3888d9001"
          },
          "paymentMode": {
            "type": "string",
            "enum": [
              "CASH",
              "CHEQUE",
              "UPI",
              "BANK_TRANSFER"
            ],
            "example": "BANK_TRANSFER"
          },
          "amount": {
            "type": "number",
            "example": 50000
          },
          "paymentDate": {
            "type": "string",
            "format": "date-time"
          },
          "allocations": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "invoiceId": {
                  "type": "string",
                  "example": "6aae3198a10ec17c11eafee0"
                },
                "amountApplied": {
                  "type": "number",
                  "example": 13275
                },
                "allocatedAt": {
                  "type": "string",
                  "format": "date-time"
                }
              }
            }
          },
          "unallocatedAmount": {
            "type": "number",
            "example": 36725
          },
          "receiptUpload": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "paymentImages": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "status": {
            "type": "string",
            "enum": [
              "RECEIVED",
              "PARTIALLY_ALLOCATED",
              "FULLY_ALLOCATED"
            ],
            "example": "PARTIALLY_ALLOCATED"
          },
          "remarks": {
            "type": "string",
            "example": "Payment cleared"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "AllocatePaymentRequest": {
        "type": "object",
        "required": [
          "allocations"
        ],
        "properties": {
          "allocations": {
            "type": "array",
            "items": {
              "type": "object",
              "required": [
                "invoiceId",
                "amountApplied"
              ],
              "properties": {
                "invoiceId": {
                  "type": "string",
                  "example": "6aae3198a10ec17c11eafee0"
                },
                "amountApplied": {
                  "type": "number",
                  "example": 45000
                }
              }
            }
          }
        }
      },
      "CustomerLedgerEntry": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aae3280a10ec17c11eafef0"
          },
          "customerId": {
            "type": "string",
            "example": "6aaa61e8e887094d74cdabe3"
          },
          "entryType": {
            "type": "string",
            "enum": [
              "INVOICE_DEBIT",
              "PAYMENT_CREDIT"
            ],
            "example": "INVOICE_DEBIT"
          },
          "referenceType": {
            "type": "string",
            "enum": [
              "INVOICE",
              "PAYMENT"
            ],
            "example": "INVOICE"
          },
          "referenceId": {
            "type": "string",
            "example": "6aae3198a10ec17c11eafee0"
          },
          "referenceNumber": {
            "type": "string",
            "example": "INV-20260919-0001"
          },
          "description": {
            "type": "string",
            "example": "Invoice INV-20260919-0001 issued"
          },
          "debit": {
            "type": "number",
            "example": 13275
          },
          "credit": {
            "type": "number",
            "example": 0
          },
          "amount": {
            "type": "number",
            "example": 13275
          },
          "runningBalance": {
            "type": "number",
            "example": 13275
          },
          "entryDate": {
            "type": "string",
            "format": "date-time"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "CreateFollowUpScheduleRequest": {
        "type": "object",
        "required": [
          "invoiceId"
        ],
        "properties": {
          "invoiceId": {
            "type": "string",
            "description": "BillingInvoice ObjectId to create follow-up schedule for (idempotent)",
            "example": "6aae55ea7e8280c9ac0e7f39"
          }
        }
      },
      "EscalateScheduleRequest": {
        "type": "object",
        "required": [
          "level"
        ],
        "properties": {
          "level": {
            "type": "string",
            "enum": [
              "LEVEL_1",
              "LEVEL_2",
              "LEVEL_3"
            ],
            "description": "Target escalation level",
            "example": "LEVEL_2"
          },
          "reason": {
            "type": "string",
            "description": "Supervisor reason for manual escalation",
            "example": "Customer promised payment delayed multiple times"
          }
        }
      },
      "LogFollowUpActivityRequest": {
        "type": "object",
        "required": [
          "invoiceId",
          "activityType",
          "remarks",
          "outcome"
        ],
        "properties": {
          "invoiceId": {
            "type": "string",
            "description": "BillingInvoice ObjectId",
            "example": "6aae55ea7e8280c9ac0e7f39"
          },
          "activityType": {
            "type": "string",
            "enum": [
              "CALL",
              "MEETING",
              "WHATSAPP",
              "EMAIL",
              "SMS"
            ],
            "example": "CALL"
          },
          "remarks": {
            "type": "string",
            "description": "Notes on conversation and outreach",
            "example": "Spoke with Accounts Head Mr. Sharma. Promised RTGS transfer by Thursday."
          },
          "outcome": {
            "type": "string",
            "enum": [
              "PROMISED_DATE",
              "NO_RESPONSE",
              "DISPUTE",
              "PARTIAL_PAYMENT_PROMISED",
              "PAID",
              "OTHER"
            ],
            "example": "PROMISED_DATE"
          },
          "promisedPaymentDate": {
            "type": "string",
            "format": "date-time",
            "description": "Optional promised date if customer agreed to pay",
            "example": "2026-09-24T10:00:00.000Z"
          },
          "nextFollowUpDate": {
            "type": "string",
            "format": "date-time",
            "description": "Optional date to follow up next",
            "example": "2026-09-25T10:00:00.000Z"
          }
        }
      },
      "DashboardResponse": {
        "type": "object",
        "properties": {
          "success": {
            "type": "boolean",
            "example": true
          },
          "user": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "name": {
                "type": "string",
                "example": "Admin User"
              },
              "role": {
                "type": "string",
                "example": "admin"
              }
            }
          },
          "totalWidgets": {
            "type": "integer",
            "example": 17
          },
          "timestamp": {
            "type": "string",
            "format": "date-time"
          },
          "widgets": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/DashboardWidget"
            }
          }
        }
      },
      "UserDashboardPreference": {
        "type": "object",
        "properties": {
          "widgetOrder": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "MANAGEMENT_DASHBOARD",
              "ORDER_SUMMARY",
              "QC_STATUS"
            ]
          },
          "hiddenWidgets": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "COLOUR_INVENTORY_SUMMARY"
            ]
          }
        }
      },
      "DashboardCacheStatus": {
        "type": "object",
        "properties": {
          "totalCachedEntries": {
            "type": "integer",
            "example": 12
          },
          "stats": {
            "type": "object",
            "properties": {
              "hits": {
                "type": "integer",
                "example": 140
              },
              "misses": {
                "type": "integer",
                "example": 18
              },
              "evictions": {
                "type": "integer",
                "example": 4
              }
            }
          },
          "entries": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "cacheKey": {
                  "type": "string",
                  "example": "ORDER_SUMMARY_ADMIN_GLOBAL"
                },
                "widgetKey": {
                  "type": "string",
                  "example": "ORDER_SUMMARY"
                },
                "roleKey": {
                  "type": "string",
                  "example": "ADMIN_GLOBAL"
                },
                "ttlRemainingSeconds": {
                  "type": "integer",
                  "example": 45
                }
              }
            }
          }
        }
      },
      "ReportDefinition": {
        "type": "object",
        "properties": {
          "reportKey": {
            "type": "string",
            "example": "CUSTOMER_ORDER_REPORT"
          },
          "label": {
            "type": "string",
            "example": "Customer Order Report"
          },
          "dataSourceModule": {
            "type": "string",
            "example": "Module 5 / Orders"
          },
          "dateFilterField": {
            "type": "string",
            "example": "createdAt"
          },
          "active": {
            "type": "boolean",
            "example": true
          },
          "applicableRoles": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "admin",
              "management",
              "sales_manager"
            ]
          },
          "columnsCount": {
            "type": "integer",
            "example": 8
          }
        }
      },
      "ReportColumn": {
        "type": "object",
        "properties": {
          "columnKey": {
            "type": "string",
            "example": "orderNumber"
          },
          "label": {
            "type": "string",
            "example": "Order Number"
          },
          "dataPath": {
            "type": "string",
            "example": "orderNumber"
          },
          "dataType": {
            "type": "string",
            "enum": [
              "STRING",
              "NUMBER",
              "DATE",
              "BOOLEAN"
            ],
            "example": "STRING"
          },
          "sortable": {
            "type": "boolean",
            "example": true
          },
          "exportable": {
            "type": "boolean",
            "example": true
          },
          "displayOrder": {
            "type": "integer",
            "example": 1
          },
          "visible": {
            "type": "boolean",
            "example": true
          }
        }
      },
      "ReportDataResponse": {
        "type": "object",
        "properties": {
          "success": {
            "type": "boolean",
            "example": true
          },
          "reportKey": {
            "type": "string",
            "example": "BILLING_INVOICE_REPORT"
          },
          "label": {
            "type": "string",
            "example": "Billing & Invoice Report"
          },
          "dataSourceModule": {
            "type": "string",
            "example": "Module 28 / Billing & Accounts"
          },
          "dateRange": {
            "type": "object",
            "properties": {
              "startDate": {
                "type": "string",
                "format": "date-time"
              },
              "endDate": {
                "type": "string",
                "format": "date-time"
              }
            }
          },
          "columns": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/ReportColumn"
            }
          },
          "pagination": {
            "type": "object",
            "properties": {
              "total": {
                "type": "integer",
                "example": 45
              },
              "page": {
                "type": "integer",
                "example": 1
              },
              "limit": {
                "type": "integer",
                "example": 50
              },
              "totalPages": {
                "type": "integer",
                "example": 1
              }
            }
          },
          "data": {
            "type": "array",
            "items": {
              "type": "object"
            }
          }
        }
      },
      "ExportJobStatusResponse": {
        "type": "object",
        "properties": {
          "success": {
            "type": "boolean",
            "example": true
          },
          "job": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string",
                "example": "job_1710839201948_abc123"
              },
              "reportKey": {
                "type": "string",
                "example": "DISPATCH_REPORT"
              },
              "format": {
                "type": "string",
                "enum": [
                  "EXCEL",
                  "PDF"
                ],
                "example": "EXCEL"
              },
              "status": {
                "type": "string",
                "enum": [
                  "PENDING",
                  "PROCESSING",
                  "COMPLETED",
                  "FAILED"
                ],
                "example": "COMPLETED"
              },
              "progress": {
                "type": "integer",
                "example": 100
              },
              "totalRecords": {
                "type": "integer",
                "example": 1250
              },
              "downloadUrl": {
                "type": "string",
                "example": "/api/reports/export-jobs/job_1710839201948_abc123?download=true"
              }
            }
          }
        }
      },
      "SavedReportTemplate": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "example": "tpl_1710839201948"
          },
          "name": {
            "type": "string",
            "example": "Monthly Overdue Billing"
          },
          "reportKey": {
            "type": "string",
            "example": "CUSTOMER_OUTSTANDING_REPORT"
          },
          "scope": {
            "type": "string",
            "enum": [
              "PERSONAL",
              "SHARED"
            ],
            "example": "PERSONAL"
          },
          "selectedColumns": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "example": [
              "customerName",
              "customerCode",
              "totalOutstanding",
              "overdueAmount"
            ]
          },
          "filters": {
            "type": "object"
          },
          "defaultSort": {
            "type": "object",
            "properties": {
              "field": {
                "type": "string",
                "example": "totalOutstanding"
              },
              "direction": {
                "type": "integer",
                "example": -1
              }
            }
          },
          "createdBy": {
            "type": "string",
            "example": "6aae2ddfeea5da85e622700a"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "ActivityLogResponse": {
        "type": "object",
        "properties": {
          "success": {
            "type": "boolean",
            "example": true
          },
          "total": {
            "type": "integer",
            "example": 142
          },
          "page": {
            "type": "integer",
            "example": 1
          },
          "limit": {
            "type": "integer",
            "example": 50
          },
          "totalPages": {
            "type": "integer",
            "example": 3
          },
          "data": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/ActivityLogEntry"
            }
          }
        }
      },
      "ActivityLogEntry": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aae82bf17f147070d304910"
          },
          "user": {
            "type": "object",
            "properties": {
              "_id": {
                "type": "string",
                "example": "6aae2ddfeea5da85e622700a"
              },
              "name": {
                "type": "string",
                "example": "Ghanshyam Patel"
              },
              "email": {
                "type": "string",
                "example": "ghanshyam@niltone.com"
              },
              "role": {
                "type": "string",
                "example": "admin"
              }
            }
          },
          "userNameSnapshot": {
            "type": "string",
            "example": "Ghanshyam Patel"
          },
          "moduleKey": {
            "type": "string",
            "example": "BILLING"
          },
          "actionType": {
            "type": "string",
            "enum": [
              "CREATE",
              "UPDATE",
              "DELETE",
              "APPROVE",
              "ROUTE",
              "ALLOCATE",
              "QC",
              "PAYMENT",
              "ESCALATE",
              "REGENERATE",
              "LOGIN",
              "LOGOUT",
              "PERMISSION_CHANGE",
              "CONFIG_CHANGE"
            ],
            "example": "APPROVE"
          },
          "entityType": {
            "type": "string",
            "example": "BillingInvoice"
          },
          "entityId": {
            "type": "string",
            "example": "6aae58765c00499469fe6834"
          },
          "entityLabel": {
            "type": "string",
            "example": "Invoice #INV-20260919-0018"
          },
          "changeSummary": {
            "type": "object"
          },
          "fullDiffException": {
            "type": "boolean",
            "example": false
          },
          "ipAddress": {
            "type": "string",
            "example": "127.0.0.1"
          },
          "userAgent": {
            "type": "string",
            "example": "Mozilla/5.0"
          },
          "status": {
            "type": "string",
            "example": "SUCCESS"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "EntityTimelineResponse": {
        "type": "object",
        "properties": {
          "success": {
            "type": "boolean",
            "example": true
          },
          "entityType": {
            "type": "string",
            "example": "CoatingRun"
          },
          "entityId": {
            "type": "string",
            "example": "6aae2ddfeea5da85e622700d"
          },
          "count": {
            "type": "integer",
            "example": 4
          },
          "timeline": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/ActivityLogEntry"
            }
          }
        }
      },
      "UserTimelineResponse": {
        "type": "object",
        "properties": {
          "success": {
            "type": "boolean",
            "example": true
          },
          "userId": {
            "type": "string",
            "example": "6aae2ddfeea5da85e622700a"
          },
          "count": {
            "type": "integer",
            "example": 28
          },
          "history": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/ActivityLogEntry"
            }
          }
        }
      },
      "CustomerDocument": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa89f1023ad12b9c9f01205"
          },
          "originalName": {
            "type": "string",
            "example": "GST_Certificate.pdf"
          },
          "fileUrl": {
            "type": "string",
            "example": "https://res.cloudinary.com/djn7ivlo7/image/upload/v1789366229/niltone/customer-docs/GST_1789366229.pdf"
          },
          "fileType": {
            "type": "string",
            "example": "application/pdf"
          },
          "fileSize": {
            "type": "number",
            "example": 45020
          },
          "publicId": {
            "type": "string",
            "example": "niltone/customer-docs/GST_1789366229"
          },
          "documentType": {
            "type": "string",
            "enum": [
              "GST Certificate",
              "PAN Card",
              "MSME Certificate",
              "Company Profile",
              "Technical Spec",
              "QC Agreement",
              "NDA",
              "PO / Contract",
              "Other"
            ],
            "example": "GST Certificate"
          },
          "uploadedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "QuotationItem": {
        "type": "object",
        "required": [
          "productOrService",
          "quantity",
          "rate",
          "uom"
        ],
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa99e1201ab34cd56ef7801"
          },
          "productOrService": {
            "type": "string",
            "example": "Powder Coating Service"
          },
          "productCode": {
            "type": "string",
            "example": "PC-AL-WHITE"
          },
          "customerColourCode": {
            "type": "string",
            "example": "NIC.1004",
            "description": "Customer Colour Code"
          },
          "niltoneColourCode": {
            "type": "string",
            "example": "NILTON4",
            "description": "Niltone Colour code"
          },
          "description": {
            "type": "string",
            "example": "Pure Polyester Glossy White RAL 9016 coating"
          },
          "quantity": {
            "type": "number",
            "example": 500
          },
          "uom": {
            "type": "string",
            "example": "Meter",
            "enum": [
              "Meter",
              "SqFt",
              "Kg",
              "Pcs",
              "Rft"
            ]
          },
          "rate": {
            "type": "number",
            "example": 45
          },
          "discount": {
            "type": "number",
            "example": 5,
            "description": "Discount percentage (0-100%)"
          },
          "taxPercent": {
            "type": "number",
            "example": 18,
            "description": "GST percentage"
          },
          "amount": {
            "type": "number",
            "example": 25222.5,
            "description": "Calculated item final amount"
          }
        }
      },
      "TechnicalParams": {
        "type": "object",
        "description": "Technical Parameter Planning Baseline for Module 6 Production Planning",
        "properties": {
          "totalPowderNeeded": {
            "type": "number",
            "example": 25.5,
            "description": "Total powder needed in KG"
          },
          "airSpeed": {
            "type": "number",
            "example": 12,
            "description": "Air speed"
          },
          "gunSpeed": {
            "type": "number",
            "example": 35,
            "description": "Gun speed"
          },
          "powderSpeed": {
            "type": "number",
            "example": 40,
            "description": "Powder output speed"
          },
          "conveyorSpeed": {
            "type": "number",
            "example": 1.8,
            "description": "Conveyor line speed in m/min"
          },
          "temperature": {
            "type": "number",
            "example": 200,
            "description": "Oven curing temperature in Celsius"
          },
          "holdTime": {
            "type": "number",
            "example": 10,
            "description": "Oven hold/curing time in minutes"
          },
          "totalGuns": {
            "type": "number",
            "example": 8,
            "description": "Total spray guns active"
          },
          "gunsHeightMin": {
            "type": "number",
            "example": 300,
            "description": "Minimum gun height in MM"
          },
          "gunsHeightMax": {
            "type": "number",
            "example": 1200,
            "description": "Maximum gun height in MM"
          }
        }
      },
      "QcParams": {
        "type": "object",
        "description": "QC Parameter Planning Baseline for Production QC (Expected vs Actual)",
        "properties": {
          "thickness": {
            "type": "number",
            "example": 65,
            "description": "Expected coating thickness in microns"
          },
          "mek": {
            "type": "string",
            "example": "Pass (50 double rubs)",
            "description": "MEK solvent rub resistance standard"
          },
          "gloss": {
            "type": "number",
            "example": 85,
            "description": "Expected gloss level percentage (e.g. 85%)"
          },
          "micron": {
            "type": "number",
            "example": 70,
            "description": "Max allowed micron tolerance"
          }
        }
      },
      "StatusHistoryEntry": {
        "type": "object",
        "properties": {
          "status": {
            "type": "string",
            "example": "CONFIRMED"
          },
          "changedBy": {
            "type": "string",
            "example": "6a9bbf8a4d990c0197440533"
          },
          "remark": {
            "type": "string",
            "example": "Order confirmed and auto-released"
          },
          "changedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "AmendmentEntry": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "6aa99e1201ab34cd56ef7901"
          },
          "reason": {
            "type": "string",
            "example": "Customer requested change in RAL colour shade to RAL 9010"
          },
          "changedFields": {
            "type": "object"
          },
          "requestedBy": {
            "type": "string",
            "example": "6a9bbf8a4d990c0197440533"
          },
          "approvedBy": {
            "type": "string",
            "example": "6a9bbf8a4d990c0197440532"
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "CreateProductionPlanRowInput": {
        "type": "object",
        "required": [
          "challanId",
          "plannedQty"
        ],
        "properties": {
          "challanId": {
            "type": "string",
            "example": "6aa7d1340fdf7d458763d1cc"
          },
          "plannedQty": {
            "type": "number",
            "example": 250
          },
          "priorityLevel": {
            "type": "string",
            "enum": [
              "LOW",
              "NORMAL",
              "HIGH",
              "URGENT"
            ],
            "example": "NORMAL"
          },
          "planDateRow": {
            "type": "string",
            "format": "date",
            "example": "2026-09-20"
          },
          "remarks": {
            "type": "string",
            "example": "Priority job for automotive exterior"
          },
          "unitSelection": {
            "type": "string",
            "enum": [
              "UNIT_1",
              "UNIT_2",
              "UNIT_3"
            ],
            "example": "UNIT_1"
          },
          "machineSelection": {
            "type": "string",
            "example": "Booth Line 1"
          },
          "technicalParams": {
            "$ref": "#/components/schemas/TechnicalParams"
          },
          "qcParams": {
            "$ref": "#/components/schemas/QcParams"
          }
        }
      },
      "LotMemberRow": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "660000000000000000000001"
          },
          "item": {
            "type": "string",
            "example": "Aluminum Extrusion Section 40x20"
          },
          "plannedQty": {
            "type": "number",
            "example": 120
          },
          "routeStatus": {
            "type": "string",
            "example": "ROUTED_TO_BASKET_FILLING"
          },
          "currentStage": {
            "type": "string",
            "example": "BASKET_TROLLEY"
          },
          "stageLevel": {
            "type": "number",
            "example": 1
          },
          "customer": {
            "type": "string",
            "example": "Acme Facades Ltd"
          }
        }
      },
      "ReceivingItemInput": {
        "type": "object",
        "required": [
          "itemName",
          "challanQty"
        ],
        "properties": {
          "itemName": {
            "type": "string",
            "example": "Aluminium Extrusion Section 6063"
          },
          "customerColourCode": {
            "type": "string",
            "example": "NIC.2001"
          },
          "niltoneColourCode": {
            "type": "string",
            "example": "NILTON4"
          },
          "sizeHeight": {
            "type": "number",
            "example": 12
          },
          "uom": {
            "type": "string",
            "example": "PCS"
          },
          "sizeMm": {
            "type": "number",
            "example": 3657
          },
          "challanQty": {
            "type": "number",
            "example": 500
          },
          "colourRequirement": {
            "type": "string",
            "example": "Glossy Pure Polyester White"
          },
          "weight": {
            "type": "number",
            "example": 1250.5
          },
          "specialInstructions": {
            "type": "string",
            "example": "Careful handling, thin gauge profiles"
          },
          "priority": {
            "type": "string",
            "enum": [
              "LOW",
              "NORMAL",
              "HIGH",
              "URGENT"
            ],
            "example": "NORMAL"
          }
        }
      },
      "VehicleDetails": {
        "type": "object",
        "required": [
          "vehicleNumber"
        ],
        "properties": {
          "vehicleNumber": {
            "type": "string",
            "example": "MH-04-AB-1234"
          },
          "vehicleType": {
            "type": "string",
            "example": "10-Ton Truck / Eicher"
          }
        }
      },
      "DriverDetails": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string",
            "example": "Ramesh Kumar"
          },
          "contactNumber": {
            "type": "string",
            "example": "9876543210"
          },
          "licenseNo": {
            "type": "string",
            "example": "MH0420180012345"
          }
        }
      },
      "TransportDetails": {
        "type": "object",
        "properties": {
          "transporterName": {
            "type": "string",
            "example": "VRL Logistics Ltd"
          },
          "lrNumber": {
            "type": "string",
            "example": "LR-2026-9812"
          }
        }
      },
      "InvoiceSnapshot": {
        "type": "object",
        "properties": {
          "customerName": {
            "type": "string",
            "example": "Apex Windows & Facades Pvt Ltd"
          },
          "customerCode": {
            "type": "string",
            "example": "CUST-009"
          },
          "gstNumber": {
            "type": "string",
            "example": "24AAACA1234A1Z5"
          },
          "billingAddress": {
            "type": "object"
          },
          "lineItems": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/BillingLineItem"
            }
          },
          "subtotal": {
            "type": "number",
            "example": 11250
          },
          "gstRate": {
            "type": "number",
            "example": 18
          },
          "gstAmount": {
            "type": "number",
            "example": 2025
          },
          "discount": {
            "type": "number",
            "example": 0
          },
          "totalAmount": {
            "type": "number",
            "example": 13275
          },
          "paymentTerms": {
            "type": "string",
            "example": "Net 30 Days"
          }
        }
      },
      "DashboardWidget": {
        "type": "object",
        "properties": {
          "widgetKey": {
            "type": "string",
            "example": "ORDER_SUMMARY"
          },
          "label": {
            "type": "string",
            "example": "Order Summary"
          },
          "description": {
            "type": "string",
            "example": "Sales orders grouped by current lifecycle status"
          },
          "dataSourceModule": {
            "type": "string",
            "example": "Module 5 / Orders"
          },
          "aggregationType": {
            "type": "string",
            "enum": [
              "COUNT_BY_STATUS",
              "SUM",
              "LIST_TOP_N",
              "DEVIATION_METRICS",
              "ALERT_LIST",
              "COMPOSITE"
            ],
            "example": "COUNT_BY_STATUS"
          },
          "displayOrder": {
            "type": "integer",
            "example": 2
          },
          "computedAt": {
            "type": "string",
            "format": "date-time"
          },
          "isCached": {
            "type": "boolean",
            "example": true
          },
          "data": {
            "type": "object",
            "properties": {
              "totalOrders": {
                "type": "integer",
                "example": 24
              },
              "totalValue": {
                "type": "number",
                "example": 540000
              },
              "byStatus": {
                "type": "object",
                "example": {
                  "CONFIRMED": 12,
                  "IN_PRODUCTION": 8,
                  "COMPLETED": 4
                }
              },
              "drillDownFilter": {
                "type": "object",
                "example": {
                  "module": "Sales Orders",
                  "route": "/api/sales-orders",
                  "filterKey": "status"
                }
              }
            }
          }
        }
      },
      "BillingLineItem": {
        "type": "object",
        "properties": {
          "dispatchLoadItemId": {
            "type": "string",
            "example": "6aae30c2a10ec17c11eafed5"
          },
          "challanNo": {
            "type": "string",
            "example": "DC-2026-001"
          },
          "item": {
            "type": "string",
            "example": "Aluminum Section 65mm"
          },
          "productMaterialType": {
            "type": "string",
            "example": "Powder Coated Extrusion Section"
          },
          "quantity": {
            "type": "number",
            "example": 250
          },
          "rate": {
            "type": "number",
            "example": 45
          },
          "amount": {
            "type": "number",
            "example": 11250
          },
          "bundleCount": {
            "type": "number",
            "example": 5
          },
          "sizeInMM": {
            "type": "number",
            "example": 4200
          },
          "perPcsMm": {
            "type": "number",
            "example": 4200
          }
        }
      },
      "City": {
        "type": "object",
        "properties": {
          "_id": {
            "type": "string",
            "example": "65b2149bbf8a4d990c019740"
          },
          "cityName": {
            "type": "string",
            "example": "Ahmedabad"
          },
          "cityCode": {
            "type": "string",
            "example": "AMD"
          },
          "state": {
            "type": "string",
            "example": "Gujarat"
          },
          "country": {
            "type": "string",
            "example": "India"
          },
          "pincode": {
            "type": "string",
            "example": "380001"
          },
          "tier": {
            "type": "string",
            "enum": ["Tier-1", "Tier-2", "Tier-3", "Other"],
            "example": "Tier-1"
          },
          "areaCount": {
            "type": "number",
            "example": 5
          },
          "isActive": {
            "type": "boolean",
            "example": true
          },
          "createdAt": {
            "type": "string",
            "format": "date-time"
          },
          "updatedAt": {
            "type": "string",
            "format": "date-time"
          }
        }
      },
      "CreateCityRequest": {
        "type": "object",
        "required": ["cityName"],
        "properties": {
          "cityName": {
            "type": "string",
            "example": "Ahmedabad"
          },
          "cityCode": {
            "type": "string",
            "example": "AMD"
          },
          "state": {
            "type": "string",
            "example": "Gujarat"
          },
          "country": {
            "type": "string",
            "example": "India"
          },
          "pincode": {
            "type": "string",
            "example": "380001"
          },
          "tier": {
            "type": "string",
            "enum": ["Tier-1", "Tier-2", "Tier-3", "Other"],
            "example": "Tier-1"
          },
          "isActive": {
            "type": "boolean",
            "example": true
          }
        }
      }
    }
  },
  "security": [
    {
      "bearerAuth": []
    }
  ],
  "tags": [
    {
      "name": "Health",
      "description": "Server Health Check & System Status"
    },
    {
      "name": "Auth",
      "description": "Authentication and user profile management"
    },
    {
      "name": "Role Master",
      "description": "Role Master management with linked Department and Designation and customizable permissions"
    },
    {
      "name": "Department Master",
      "description": "Organizational Department Master and nested Designations management"
    },
    {
      "name": "Designation Master",
      "description": "Designation Master and hierarchy levels management"
    },
    {
      "name": "City Master",
      "description": "Geographical City Master for territory mapping, logistics, lead distribution, and area linking"
    },
    {
      "name": "Notification Management (Module 30)",
      "description": "Centralized notification engine, dynamic type master (14 PDF catalog types), multi-channel delivery (In-App, WhatsApp, SMS, Email), failed delivery retry, daily production digest, and user feed."
    },
    {
      "name": "User Management (Admin)",
      "description": "User CRUD and role assignment (Admin only)"
    },
    {
      "name": "Tasks",
      "description": "Task creation, assignment, lifecycle, completion, and scoping"
    },
    {
      "name": "Task Frequency & Recurring",
      "description": "Frequency rule configuration & recurring task engine"
    },
    {
      "name": "Holidays",
      "description": "Holiday calendar management & working day rules"
    },
    {
      "name": "Weekly Off",
      "description": "Weekly off schedule (Organization & User scope)"
    },
    {
      "name": "Doer Score",
      "description": "Performance doer score calculation & leaderboard"
    },
    {
      "name": "Reports",
      "description": "Role-scoped analytical reports and aggregations"
    },
    {
      "name": "Task Settings (Admin)",
      "description": "System-wide task configuration & score weights"
    },
    {
      "name": "CRM - Leads & Customers",
      "description": "Lead pipeline transitions, area assignment, and customer master"
    },
    {
      "name": "CRM - Follow-ups",
      "description": "GPS-tracked date-wise and stage-wise follow-up logs with offline capture"
    },
    {
      "name": "CRM - Samples",
      "description": "Sample request tracking with flexible quotation linkage"
    },
    {
      "name": "CRM - Orders",
      "description": "Order conversion, ERP production webhook trigger, and dispatch milestones"
    },
    {
      "name": "CRM - Invoices & Payments",
      "description": "Post-dispatch invoicing, payment collection screen, and transaction receipts"
    },
    {
      "name": "CRM - Customer Service & Quality",
      "description": "Post-dispatch quality/quantity call, complaints, and service requests"
    },
    {
      "name": "CRM - Tickets & Subtasks",
      "description": "Complaint resolution tickets, multiple log entries, internal subtasks, and feedback closure"
    },
    {
      "name": "CRM - Material Rejections",
      "description": "Stage-wise material rejection logs with manager/customer approval tracking"
    },
    {
      "name": "CRM - Customer Journey & History",
      "description": "Chronological timeline of all customer events and user activities"
    },
    {
      "name": "CRM - Masters & Areas",
      "description": "Area territory management, manager/executive hierarchy assignment, and permissions"
    },
    {
      "name": "CRM - Reports",
      "description": "Comprehensive reports for Leads, Sales, Quotations, Orders, Payments, and Service"
    },
    {
      "name": "CRM - ERP Integration",
      "description": "Pluggable order push webhook for production planning"
    },
    {
      "name": "Plant Master",
      "description": "Foundational Master defining multi-unit physical production facilities (Unit 1, Unit 2, Unit 3). Plant Code is the root immutable key referenced across Production Planning, Material Receiving, Basket/Trolley, and User Role assignments."
    },
    {
      "name": "Customer Management",
      "description": "Customer Master management with auto-generated unique customer codes (C-001), multi-contacts, GST info, separate billing/delivery addresses, technical/QC specs, Cloudinary documents, and CRM lead conversion."
    },
    {
      "name": "Quotation Management",
      "description": "Complete production-ready Quotation Management for Niltone powder coating: Customer selection, multi-item pricing, server-calculated totals (subtotal, discounts, GST, grand total), approval workflow, PDF generation, revision tracking, customer accept/reject, and auto-expiry."
    },
    {
      "name": "Sales Management",
      "description": "Module 5: Sales Management — Converts customer-approved Quotation into Confirmed Sales Order, locking commercial & technical terms and auto-releasing to Module 10 Material Receiving. Captures technical & QC parameter baselines for Production Planning."
    },
    {
      "name": "Production Planning",
      "description": "Module 6: Production Planning (v2) — Concurrency-safe Available Qty management, referenced-row architecture, live Challan data integration, explicit Technical & QC deviations tracking, and live routing to Basket Filling or Conveyor Loading."
    },
    {
      "name": "Lot Planning & Creation",
      "description": "Module 8: Lot Planning & Lot Creation — Formal grouping unit aggregating approved ProductionPlanRows under a unique lotNumber. Live progress tracking across execution stages (Basket -> Pretreatment -> Heating -> Coating -> Oven -> QC -> Packing -> Dispatch), concurrency-safe atomic claiming, status aggregation, and feed to Dashboard & Reports."
    },
    {
      "name": "Material Receiving & Verification",
      "description": "Module: Material Receiving & Verification — Entry-gate for physical material intake. Challan logging, line-item quantity verification (accepted + rejected == received), category classification (With/Without Pretreatment), rejection records, and auto-flip to availableForPlanning."
    },
    {
      "name": "Basket / Trolley Management",
      "description": "Module 9: Basket / Trolley Management (v2) — Pending loading queue, Challan & Item smart search, zero manual entry enforcement, full 3-layer linkage model (planRowId/challanId/challanItemId), atomic plannedQty reservation, and physical trolley loading lifecycle."
    },
    {
      "name": "Pretreatment Management & QC",
      "description": "Module 11: Pretreatment Management (+ Pretreatment QC) — 9-tank chemical pretreatment process tracking, length-based tank routing (>20ft -> Tank 2, else Tank 1), sequential tank execution, Pretreatment QC gatekeeper before Heating (Module 12), and material rerouting."
    },
    {
      "name": "Heating Management & QC",
      "description": "Module 12: Heating Management (+ Heating QC) — Oven heating run lifecycle, expected vs actual temperature & hold time deviations, Heating QC gatekeeper, and Customer-wise Segregation handoff."
    },
    {
      "name": "Coating & Conveyor Management",
      "description": "Module 13: Coating & Conveyor Management — Multi-unit spray booth coating runs (Unit 1, 2, 3), technical parameter deviation tracking with mandatory auto-approval, in-line booth QC, 4-bucket quantity reconciliation, and downstream handoff to Oven / Packing."
    },
    {
      "name": "Oven Management",
      "description": "Module 14: Oven Management — Physical curing stage connecting Module 13 (Coating & Conveyor) to Module 15 (Production QC). Features atomic quantity allocation, expected-vs-actual temperature & duration deviation detection, live material/customer chain resolution, and Production QC notification."
    },
    {
      "name": "Production Quality Control (QC)",
      "description": "Module 15: Production Quality Control — Reusable QC engine covering COATING_OVEN stage (after Oven curing, feeds Packing) and FINAL stage (feeds Dispatch). Features dynamic checklist evaluation, strict 4-way quantity reconciliation, mandatory rejection images, two-stage approval gatekeeper, rework routing, and hold resolution."
    },
    {
      "name": "Packing Management",
      "description": "Module 23: Packing Management — Post-QC physical bundle packaging with dynamic packing types, concurrency-safe atomic reservation, planned vs actual fill tracking, odd-pcs calculation, inspector segregation of duties, and downstream handoffs to Module 24 (Sticker/QR) and Module 25 (Dispatch)."
    },
    {
      "name": "Sticker / QR Code Management",
      "description": "Module 24: Unique QR code & printable sticker generation for Packing Bundles, physical printSnapshot freezing, and live production traceability lookup."
    },
    {
      "name": "Dispatch / Material Loading",
      "description": "Module 25: Dispatch / Material Loading — Loads inspection-passed Packing Bundles onto transport vehicles, records driver/vehicle/delivery challan details, atomically claims physical bundles (concurrency-safe), marks bundles DISPATCHED in Module 23, and signals Ready for Billing to Module 28."
    },
    {
      "name": "Billing & Invoicing",
      "description": "Module 28-A: Billing & Invoicing — Converts dispatched load lines into Invoices (atomic discrete line claim), tax/discount calculations, invoice issuing and status lifecycle management."
    },
    {
      "name": "Accounts & Financial Ledger",
      "description": "Module 28-B: Accounts & Financial Ledger — Multi-mode payments/receipts recording (Cash/Cheque/UPI/Bank Transfer), customer double-entry ledger statement, receivables aging & collection analytics."
    },
    {
      "name": "Billing & Accounts",
      "description": "Module 28: Billing & Accounts — Comprehensive financial closure stage of the pipeline."
    },
    {
      "name": "Payment Follow-Up",
      "description": "Module 29: Payment Follow-Up — Active receivables management. Automatic reminder cadence scheduling, CRM-style manual outreach activity logs, server-computed days-overdue escalation rules, supervisor manual overrides, live read-through to Module 28 invoice balances, and cross-module reporting/exports."
    },
    {
      "name": "Dashboard & Analytics (Module 31)",
      "description": "Real-time, read-only aggregation layer assembled over Modules 5/6/11/12/13/14/15/23/25/28/29. Dynamic 17-widget catalog, role-based visibility, TTL caching, drill-down filters, and user preferences."
    },
    {
      "name": "Reports (Module 32)",
      "description": "Enterprise reporting engine configured across all operational and commercial modules (Orders, Receiving, Planning, Basket, Pretreatment, Heating, Coating, Oven, QC, Packing, Stickers, Dispatch, Billing, Payment Follow-Up, Aging, etc.). Supports dynamic column catalogs, date-range filtering, CSV & Landscape PDF export, async export jobs, and saved templates."
    },
    {
      "name": "Audit Logs (Module 33)",
      "description": "System-wide, passive, append-only, immutable Activity Log engine capturing who did what, when across all operational, commercial, and manufacturing modules. Features sensitive-field redaction, full-diff exception reviews, entity and user timelines, and CSV/PDF export."
    }
  ],
  "paths": {
    "/api/cities": {
      "get": {
        "tags": [
          "City Master"
        ],
        "summary": "Get all cities",
        "description": "Fetch list of all cities with support for keyword search, state filter, tier filter, and active/inactive status. Returns linked area counts.",
        "parameters": [
          {
            "name": "search",
            "in": "query",
            "required": false,
            "schema": {
              "type": "string"
            },
            "description": "Search keyword for city name, code, state, or pincode"
          },
          {
            "name": "state",
            "in": "query",
            "required": false,
            "schema": {
              "type": "string"
            },
            "description": "Filter by state name (e.g. Gujarat, Maharashtra)"
          },
          {
            "name": "tier",
            "in": "query",
            "required": false,
            "schema": {
              "type": "string",
              "enum": [
                "Tier-1",
                "Tier-2",
                "Tier-3",
                "Other"
              ]
            },
            "description": "Filter by city tier"
          },
          {
            "name": "isActive",
            "in": "query",
            "required": false,
            "schema": {
              "type": "boolean"
            },
            "description": "Filter by active status (true/false)"
          },
          {
            "name": "all",
            "in": "query",
            "required": false,
            "schema": {
              "type": "string"
            },
            "description": "Pass all=true to include both active and inactive cities"
          }
        ],
        "responses": {
          "200": {
            "description": "List of cities returned successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "number",
                      "example": 11
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/City"
                      }
                    }
                  }
                }
              }
            }
          }
        }
      },
      "post": {
        "tags": [
          "City Master"
        ],
        "summary": "Create a new city",
        "description": "Create a new city with unique name validation and automatic code generation.",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateCityRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "City created successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "City created successfully"
                    },
                    "data": {
                      "$ref": "#/components/schemas/City"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Validation error or duplicate city name"
          }
        }
      }
    },
    "/api/cities/seed": {
      "post": {
        "tags": [
          "City Master"
        ],
        "summary": "Seed default industrial cities",
        "description": "Populate database with default industrial hub cities (Ahmedabad, Surat, Vadodara, Rajkot, Mumbai, Pune, Delhi, etc.) if they do not already exist.",
        "responses": {
          "200": {
            "description": "Seeding completed successfully"
          }
        }
      }
    },
    "/api/cities/{id}": {
      "get": {
        "tags": [
          "City Master"
        ],
        "summary": "Get city by ID",
        "description": "Fetch details of a single city by its unique MongoDB identifier along with linked area count.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "City MongoDB ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "City details retrieved successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/City"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "City not found"
          }
        }
      },
      "put": {
        "tags": [
          "City Master"
        ],
        "summary": "Update city",
        "description": "Update city details, status, pincode, state, or tier with duplicate name protection.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "City MongoDB ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateCityRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "City updated successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "City updated successfully"
                    },
                    "data": {
                      "$ref": "#/components/schemas/City"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "City not found"
          }
        }
      },
      "delete": {
        "tags": [
          "City Master"
        ],
        "summary": "Delete city",
        "description": "Permanently delete city. If any Areas or Customers are linked to this city, deletion is safely blocked.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "City MongoDB ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "City deleted successfully"
          },
          "400": {
            "description": "Cannot delete city with linked active areas"
          },
          "404": {
            "description": "City not found"
          }
        }
      }
    },
    "/api/cities/{id}/toggle": {
      "patch": {
        "tags": [
          "City Master"
        ],
        "summary": "Toggle city active/inactive status",
        "description": "Quickly switch the city active status between true and false.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "City MongoDB ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Status toggled successfully"
          },
          "404": {
            "description": "City not found"
          }
        }
      }
    },
    "/api/health": {
      "get": {
        "tags": [
          "Health"
        ],
        "summary": "Server Health Check & System Status",
        "description": "Verify that the backend server is online, operational, and responsive.",
        "security": [],
        "responses": {
          "200": {
            "description": "Server is online and running smoothly",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "status": {
                      "type": "string",
                      "example": "ONLINE"
                    },
                    "message": {
                      "type": "string",
                      "example": "Task Management Module Backend is running smoothly"
                    },
                    "documentation": {
                      "type": "string",
                      "example": "/api/docs"
                    },
                    "timestamp": {
                      "type": "string",
                      "format": "date-time",
                      "example": "2026-09-19T10:14:32.000Z"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/auth/register": {
      "post": {
        "tags": [
          "Auth"
        ],
        "summary": "Register User (Admin only, or first admin user)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "name",
                  "email",
                  "password"
                ],
                "properties": {
                  "name": {
                    "type": "string",
                    "example": "Aarav Sharma"
                  },
                  "email": {
                    "type": "string",
                    "example": "aarav@niltone.com"
                  },
                  "password": {
                    "type": "string",
                    "example": "password123"
                  },
                  "role": {
                    "type": "string",
                    "enum": [
                      "admin",
                      "sales_manager",
                      "sales_executive"
                    ],
                    "example": "sales_executive"
                  },
                  "reportingManager": {
                    "type": "string",
                    "example": "6a9bbf8a4d990c0197440532"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "User registered successfully"
          },
          "400": {
            "description": "Validation error / email already exists"
          },
          "403": {
            "description": "Only admin can register users"
          }
        }
      }
    },
    "/api/auth/login": {
      "post": {
        "tags": [
          "Auth"
        ],
        "summary": "User Login & Obtain JWT Token",
        "security": [],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "email",
                  "password"
                ],
                "properties": {
                  "email": {
                    "type": "string",
                    "example": "admin@niltone.com"
                  },
                  "password": {
                    "type": "string",
                    "example": "adminPassword123"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Login successful with JWT token and user profile"
          },
          "401": {
            "description": "Invalid email or password"
          }
        }
      }
    },
    "/api/auth/me": {
      "get": {
        "tags": [
          "Auth"
        ],
        "summary": "Get Current Authenticated User Profile",
        "responses": {
          "200": {
            "description": "Current user profile with role & reporting manager"
          },
          "401": {
            "description": "Not authorized"
          }
        }
      }
    },
    "/api/auth/forgot-password": {
      "post": {
        "tags": [
          "Auth"
        ],
        "summary": "Step 1: Forgot Password - Generate & Send OTP to Email/Mobile",
        "security": [],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "email": {
                    "type": "string",
                    "example": "salesexecutive@niltone.com",
                    "description": "Registered email address"
                  },
                  "mobile": {
                    "type": "string",
                    "example": "9876543210",
                    "description": "Registered mobile number (optional alternative)"
                  },
                  "identifier": {
                    "type": "string",
                    "example": "salesexecutive@niltone.com",
                    "description": "Email or mobile (optional alternative)"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OTP generated and dispatched successfully (valid 10 minutes)",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Password reset OTP has been sent successfully to your registered email/mobile."
                    },
                    "data": {
                      "type": "object",
                      "properties": {
                        "identifier": {
                          "type": "string",
                          "example": "s***e@niltone.com"
                        },
                        "email": {
                          "type": "string",
                          "example": "s***e@niltone.com"
                        },
                        "mobile": {
                          "type": "string",
                          "example": "98****10"
                        },
                        "expiresIn": {
                          "type": "string",
                          "example": "10 minutes"
                        },
                        "otp": {
                          "type": "string",
                          "example": "482915",
                          "description": "Provided in development/test environments"
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Please provide email or mobile"
          },
          "404": {
            "description": "User not found"
          }
        }
      }
    },
    "/api/auth/verify-reset-otp": {
      "post": {
        "tags": [
          "Auth"
        ],
        "summary": "Step 2: Verify Password Reset OTP",
        "security": [],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "otp"
                ],
                "properties": {
                  "email": {
                    "type": "string",
                    "example": "salesexecutive@niltone.com"
                  },
                  "mobile": {
                    "type": "string",
                    "example": "9876543210"
                  },
                  "identifier": {
                    "type": "string",
                    "example": "salesexecutive@niltone.com"
                  },
                  "otp": {
                    "type": "string",
                    "example": "482915",
                    "description": "6-digit OTP received via email/sms"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OTP verified successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "OTP verified successfully. You can now set your new password."
                    },
                    "data": {
                      "type": "object",
                      "properties": {
                        "email": {
                          "type": "string",
                          "example": "salesexecutive@niltone.com"
                        },
                        "mobile": {
                          "type": "string",
                          "example": "9876543210"
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Invalid or expired OTP"
          },
          "404": {
            "description": "User not found"
          }
        }
      }
    },
    "/api/auth/reset-password": {
      "post": {
        "tags": [
          "Auth"
        ],
        "summary": "Step 3: Set New Password & Confirm Password",
        "security": [],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "password",
                  "confirmPassword"
                ],
                "properties": {
                  "email": {
                    "type": "string",
                    "example": "salesexecutive@niltone.com"
                  },
                  "mobile": {
                    "type": "string",
                    "example": "9876543210"
                  },
                  "identifier": {
                    "type": "string",
                    "example": "salesexecutive@niltone.com"
                  },
                  "password": {
                    "type": "string",
                    "example": "newStrongPassword123",
                    "description": "New password (min 6 characters)"
                  },
                  "confirmPassword": {
                    "type": "string",
                    "example": "newStrongPassword123",
                    "description": "Must match password exactly"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Password reset successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Password has been reset successfully. You are now logged in with your new password."
                    },
                    "data": {
                      "type": "object",
                      "properties": {
                        "_id": {
                          "type": "string"
                        },
                        "name": {
                          "type": "string"
                        },
                        "email": {
                          "type": "string"
                        },
                        "role": {
                          "type": "string"
                        },
                        "token": {
                          "type": "string"
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Passwords do not match / OTP not verified / Password too short"
          }
        }
      }
    },
    "/api/auth/logout": {
      "post": {
        "tags": [
          "Auth"
        ],
        "summary": "User Logout (Invalidate current session)",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "Logged out successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Logged out successfully"
                    }
                  }
                }
              }
            }
          },
          "401": {
            "description": "Not authorized"
          }
        }
      }
    },
    "/api/roles": {
      "get": {
        "tags": [
          "Role Master"
        ],
        "summary": "List All Roles in Role Master (with Department & Designation)",
        "parameters": [
          {
            "in": "query",
            "name": "department",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Department ID"
          },
          {
            "in": "query",
            "name": "designation",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Designation ID"
          },
          {
            "in": "query",
            "name": "module",
            "schema": {
              "type": "string",
              "enum": [
                "TASK",
                "CRM",
                "ERP",
                "ALL"
              ]
            }
          },
          {
            "in": "query",
            "name": "isActive",
            "schema": {
              "type": "boolean"
            }
          },
          {
            "in": "query",
            "name": "search",
            "schema": {
              "type": "string"
            },
            "description": "Search by role name or code"
          }
        ],
        "responses": {
          "200": {
            "description": "Array of roles with populated Department & Designation",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "number",
                      "example": 3
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/Role"
                      }
                    }
                  }
                }
              }
            }
          }
        }
      },
      "post": {
        "tags": [
          "Role Master"
        ],
        "summary": "Create New Role in Role Master (Linked with Department & Designation)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "roleName"
                ],
                "properties": {
                  "roleName": {
                    "type": "string",
                    "example": "Senior Sales Consultant"
                  },
                  "roleCode": {
                    "type": "string",
                    "example": "SR_SALES_CONSULTANT"
                  },
                  "department": {
                    "type": "string",
                    "example": "6a9e5d7af8bc3b84f42b05b0",
                    "description": "Department ID"
                  },
                  "designation": {
                    "type": "string",
                    "example": "6a9e5d7af8bc3b84f42b05b2",
                    "description": "Designation ID"
                  },
                  "module": {
                    "type": "string",
                    "enum": [
                      "TASK",
                      "CRM",
                      "ERP",
                      "ALL"
                    ],
                    "default": "TASK"
                  },
                  "permissions": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    },
                    "example": [
                      "view_task",
                      "create_task",
                      "assign_task",
                      "complete_task",
                      "view_task_reports"
                    ]
                  },
                  "description": {
                    "type": "string",
                    "example": "Handles enterprise customer sales tasks"
                  },
                  "status": {
                    "type": "string",
                    "enum": [
                      "Active",
                      "Inactive"
                    ],
                    "default": "Active",
                    "example": "Active"
                  },
                  "isActive": {
                    "type": "boolean",
                    "default": true
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Role created successfully in Role Master"
          },
          "400": {
            "description": "Duplicate role name or invalid department/designation"
          }
        }
      }
    },
    "/api/roles/{id}": {
      "get": {
        "tags": [
          "Role Master"
        ],
        "summary": "Get Role Details by ID (includes Assigned Users List)",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Role details with populated Department, Designation & Users"
          },
          "404": {
            "description": "Role not found"
          }
        }
      },
      "put": {
        "tags": [
          "Role Master"
        ],
        "summary": "Update Role in Role Master",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "roleName": {
                    "type": "string",
                    "example": "Senior Sales Consultant"
                  },
                  "department": {
                    "type": "string",
                    "example": "6a9e5d7af8bc3b84f42b05b0"
                  },
                  "designation": {
                    "type": "string",
                    "example": "6a9e5d7af8bc3b84f42b05b2"
                  },
                  "permissions": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    },
                    "example": [
                      "view_task",
                      "create_task",
                      "complete_task",
                      "view_task_reports"
                    ]
                  },
                  "description": {
                    "type": "string",
                    "example": "Updated description"
                  },
                  "isActive": {
                    "type": "boolean"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Role updated successfully"
          },
          "400": {
            "description": "Core system role cannot be renamed or deactivated"
          }
        }
      },
      "delete": {
        "tags": [
          "Role Master"
        ],
        "summary": "Delete Role (Protected against System Roles & Active Users)",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Role deleted successfully"
          },
          "400": {
            "description": "Cannot delete core system role or role with assigned users"
          },
          "404": {
            "description": "Role not found"
          }
        }
      }
    },
    "/api/roles/{id}/permissions": {
      "get": {
        "tags": [
          "Role Master"
        ],
        "summary": "Get Role Permissions (Current permissions & available permissions list)",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Role permissions retrieved successfully"
          },
          "404": {
            "description": "Role not found"
          }
        }
      },
      "put": {
        "tags": [
          "Role Master"
        ],
        "summary": "Edit/Replace Entire Permissions of a Role",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "permissions"
                ],
                "properties": {
                  "permissions": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    },
                    "example": [
                      "view_leads",
                      "create_lead",
                      "view_quotations",
                      "create_quotation"
                    ]
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Role permissions updated successfully"
          },
          "400": {
            "description": "Invalid input or role ID format"
          }
        }
      },
      "delete": {
        "tags": [
          "Role Master"
        ],
        "summary": "Remove/Delete Specific Permissions from Role",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "permissions"
                ],
                "properties": {
                  "permissions": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    },
                    "example": [
                      "delete_lead"
                    ]
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Permissions removed from role successfully"
          },
          "400": {
            "description": "Invalid input"
          }
        }
      }
    },
    "/api/departments": {
      "get": {
        "tags": [
          "Department Master"
        ],
        "summary": "List All Departments (includes Designation & User Counts)",
        "parameters": [
          {
            "in": "query",
            "name": "isActive",
            "schema": {
              "type": "boolean"
            }
          },
          {
            "in": "query",
            "name": "search",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of departments with counts"
          }
        }
      },
      "post": {
        "tags": [
          "Department Master"
        ],
        "summary": "Create New Department",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "departmentName"
                ],
                "properties": {
                  "departmentName": {
                    "type": "string",
                    "example": "Accounts"
                  },
                  "departmentCode": {
                    "type": "string",
                    "example": "ACC"
                  },
                  "description": {
                    "type": "string",
                    "example": "Finance and billing department"
                  },
                  "isActive": {
                    "type": "boolean",
                    "default": true
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Department created successfully"
          },
          "400": {
            "description": "Validation error or duplicate name/code"
          }
        }
      }
    },
    "/api/departments/{id}": {
      "get": {
        "tags": [
          "Department Master"
        ],
        "summary": "Get Department Details with Child Designations",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Department details"
          },
          "404": {
            "description": "Department not found"
          }
        }
      },
      "put": {
        "tags": [
          "Department Master"
        ],
        "summary": "Update Department Details",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "departmentName": {
                    "type": "string",
                    "example": "Finance & Accounts"
                  },
                  "departmentCode": {
                    "type": "string",
                    "example": "FIN_ACC"
                  },
                  "description": {
                    "type": "string"
                  },
                  "isActive": {
                    "type": "boolean"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Department updated successfully"
          }
        }
      },
      "delete": {
        "tags": [
          "Department Master"
        ],
        "summary": "Safe Delete Department (Rejects if Designations or Users exist)",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Department deleted successfully"
          },
          "400": {
            "description": "Cannot delete department: associated designations or users exist"
          }
        }
      }
    },
    "/api/departments/{departmentId}/designations": {
      "get": {
        "tags": [
          "Department Master"
        ],
        "summary": "Get All Designations under a Department",
        "parameters": [
          {
            "in": "path",
            "name": "departmentId",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of designations under this department"
          }
        }
      },
      "post": {
        "tags": [
          "Department Master"
        ],
        "summary": "Create Designation directly inside a Department",
        "parameters": [
          {
            "in": "path",
            "name": "departmentId",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "designationName"
                ],
                "properties": {
                  "designationName": {
                    "type": "string",
                    "example": "Accounts Executive"
                  },
                  "designationCode": {
                    "type": "string",
                    "example": "ACC_EXEC"
                  },
                  "level": {
                    "type": "number",
                    "example": 3
                  },
                  "description": {
                    "type": "string",
                    "example": "Billing and invoice executive"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Designation created under department successfully"
          }
        }
      }
    },
    "/api/designations": {
      "get": {
        "tags": [
          "Designation Master"
        ],
        "summary": "List All Designations (with populated Department)",
        "parameters": [
          {
            "in": "query",
            "name": "department",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Department ID"
          },
          {
            "in": "query",
            "name": "isActive",
            "schema": {
              "type": "boolean"
            }
          },
          {
            "in": "query",
            "name": "search",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of designations"
          }
        }
      },
      "post": {
        "tags": [
          "Designation Master"
        ],
        "summary": "Create Designation (linked with Department)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "designationName",
                  "department"
                ],
                "properties": {
                  "designationName": {
                    "type": "string",
                    "example": "Accounts Manager"
                  },
                  "designationCode": {
                    "type": "string",
                    "example": "ACC_MGR"
                  },
                  "department": {
                    "type": "string",
                    "example": "6a9e5d7af8bc3b84f42b05b0",
                    "description": "Department ID"
                  },
                  "level": {
                    "type": "number",
                    "example": 2
                  },
                  "description": {
                    "type": "string",
                    "example": "Leads the accounts department team"
                  },
                  "isActive": {
                    "type": "boolean",
                    "default": true
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Designation created successfully"
          },
          "400": {
            "description": "Duplicate designation or invalid department"
          }
        }
      }
    },
    "/api/designations/{id}": {
      "get": {
        "tags": [
          "Designation Master"
        ],
        "summary": "Get Designation Details with Users Count",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Designation details"
          },
          "404": {
            "description": "Designation not found"
          }
        }
      },
      "put": {
        "tags": [
          "Designation Master"
        ],
        "summary": "Update Designation Details",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "designationName": {
                    "type": "string",
                    "example": "Senior Accounts Manager"
                  },
                  "designationCode": {
                    "type": "string",
                    "example": "SR_ACC_MGR"
                  },
                  "department": {
                    "type": "string",
                    "example": "6a9e5d7af8bc3b84f42b05b0"
                  },
                  "level": {
                    "type": "number",
                    "example": 2
                  },
                  "description": {
                    "type": "string"
                  },
                  "isActive": {
                    "type": "boolean"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Designation updated successfully"
          }
        }
      },
      "delete": {
        "tags": [
          "Designation Master"
        ],
        "summary": "Safe Delete Designation (Rejects if Users are assigned)",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Designation deleted successfully"
          },
          "400": {
            "description": "Cannot delete designation: assigned users exist"
          }
        }
      }
    },
    "/api/users/{id}/permissions": {
      "get": {
        "tags": [
          "User Management (Admin)"
        ],
        "summary": "Get User Permissions",
        "description": "Fetch current allowed permissions array for a specific user to populate the frontend toggles modal.",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "User permissions retrieved successfully"
          }
        }
      },
      "put": {
        "tags": [
          "User Management (Admin)"
        ],
        "summary": "Save User Permissions (Frontend Modal Action)",
        "description": "Update the 21 toggle controls for a user and persist them in the database.",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "permissions"
                ],
                "properties": {
                  "permissions": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    },
                    "example": [
                      "view_my_tasks",
                      "start_tasks",
                      "complete_tasks",
                      "create_tasks",
                      "edit_tasks"
                    ]
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "User permissions saved successfully"
          }
        }
      }
    },
    "/api/users": {
      "get": {
        "tags": [
          "User Management (Admin)"
        ],
        "summary": "Get All Users (Admin only)",
        "parameters": [
          {
            "name": "role",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by role"
          },
          {
            "name": "isActive",
            "in": "query",
            "schema": {
              "type": "boolean"
            },
            "description": "Filter active users"
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search by name or email"
          }
        ],
        "responses": {
          "200": {
            "description": "List of users"
          },
          "403": {
            "description": "Forbidden (Admin only)"
          }
        }
      },
      "post": {
        "tags": [
          "User Management (Admin)"
        ],
        "summary": "Create New User (Admin only)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "name",
                  "email",
                  "password"
                ],
                "properties": {
                  "name": {
                    "type": "string",
                    "example": "Karan Patel"
                  },
                  "email": {
                    "type": "string",
                    "example": "karan@niltone.com"
                  },
                  "password": {
                    "type": "string",
                    "example": "karanPassword123"
                  },
                  "role": {
                    "type": "string",
                    "enum": [
                      "admin",
                      "sales_manager",
                      "sales_executive"
                    ],
                    "example": "sales_executive"
                  },
                  "reportingManager": {
                    "type": "string",
                    "description": "Manager user ID"
                  },
                  "isActive": {
                    "type": "boolean",
                    "example": true
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "User created successfully"
          },
          "403": {
            "description": "Forbidden (Admin only)"
          }
        }
      }
    },
    "/api/users/{id}": {
      "put": {
        "tags": [
          "User Management (Admin)"
        ],
        "summary": "Update User Details (Admin only)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "name": {
                    "type": "string"
                  },
                  "email": {
                    "type": "string"
                  },
                  "role": {
                    "type": "string",
                    "enum": [
                      "admin",
                      "sales_manager",
                      "sales_executive"
                    ]
                  },
                  "reportingManager": {
                    "type": "string"
                  },
                  "isActive": {
                    "type": "boolean"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "User updated successfully"
          }
        }
      },
      "delete": {
        "tags": [
          "User Management (Admin)"
        ],
        "summary": "Delete User (Admin only)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "User deleted successfully"
          }
        }
      }
    },
    "/api/users/{id}/assign-role": {
      "put": {
        "tags": [
          "User Management (Admin)"
        ],
        "summary": "Assign Role to User (Admin only)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "role"
                ],
                "properties": {
                  "role": {
                    "type": "string",
                    "enum": [
                      "admin",
                      "sales_manager",
                      "sales_executive"
                    ],
                    "example": "sales_manager"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Role updated successfully"
          }
        }
      }
    },
    "/api/tasks": {
      "get": {
        "tags": [
          "Tasks"
        ],
        "summary": "List Tasks (Auto-scoped: Admin=All, Manager=Team, Executive=Own)",
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "pending",
                "in_progress",
                "completed",
                "delayed",
                "cancelled"
              ]
            }
          },
          {
            "name": "priority",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "low",
                "medium",
                "high",
                "urgent"
              ]
            }
          },
          {
            "name": "frequency",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "attachmentRule",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "compulsory",
                "optional",
                "not_required"
              ]
            }
          },
          {
            "name": "assignedTo",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "dueDateFrom",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date-time"
            }
          },
          {
            "name": "dueDateTo",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date-time"
            }
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Scoped list of tasks with pagination"
          }
        }
      },
      "post": {
        "tags": [
          "Tasks"
        ],
        "summary": "Create Task (Admin, Sales Manager for team)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "title",
                  "dueDate"
                ],
                "properties": {
                  "title": {
                    "type": "string",
                    "example": "Pitch Presentation with Client"
                  },
                  "description": {
                    "type": "string",
                    "example": "Deliver product proposal and collect signed MOM"
                  },
                  "assignedTo": {
                    "type": "string",
                    "description": "Assignee User ID"
                  },
                  "dueDate": {
                    "type": "string",
                    "format": "date-time",
                    "example": "2026-09-20T18:00:00.000Z"
                  },
                  "priority": {
                    "type": "string",
                    "enum": [
                      "low",
                      "medium",
                      "high",
                      "urgent"
                    ],
                    "default": "medium"
                  },
                  "frequency": {
                    "type": "string",
                    "enum": [
                      "one_time",
                      "daily",
                      "weekly",
                      "fortnight",
                      "fortnightly",
                      "monthly",
                      "quarterly",
                      "yearly",
                      "fourth_quarterly",
                      "custom"
                    ],
                    "default": "one_time"
                  },
                  "attachmentRule": {
                    "type": "string",
                    "enum": [
                      "compulsory",
                      "optional",
                      "not_required"
                    ],
                    "default": "optional"
                  },
                  "remarks": {
                    "type": "string",
                    "example": "Mandatory proof required"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Task created successfully"
          },
          "403": {
            "description": "Sales Manager can only assign to team members"
          }
        }
      }
    },
    "/api/tasks/my-tasks": {
      "get": {
        "tags": [
          "Tasks"
        ],
        "summary": "Get Logged-in User's Assigned Tasks (\"My Tasks\")",
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "priority",
            "in": "query",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of tasks assigned to logged-in user"
          }
        }
      }
    },
    "/api/tasks/dashboard": {
      "get": {
        "tags": [
          "Tasks"
        ],
        "summary": "Get Task Dashboard Summary & Overdue Overview",
        "responses": {
          "200": {
            "description": "Dashboard metrics, counts, today's due tasks, and overdue tasks"
          }
        }
      }
    },
    "/api/tasks/{id}": {
      "get": {
        "tags": [
          "Tasks"
        ],
        "summary": "Get Task by ID (Role-restricted)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Task details"
          },
          "403": {
            "description": "Forbidden"
          },
          "404": {
            "description": "Task not found"
          }
        }
      },
      "put": {
        "tags": [
          "Tasks"
        ],
        "summary": "Edit Task (Admin, Sales Manager only for tasks they created)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "title": {
                    "type": "string"
                  },
                  "description": {
                    "type": "string"
                  },
                  "assignedTo": {
                    "type": "string"
                  },
                  "dueDate": {
                    "type": "string",
                    "format": "date-time"
                  },
                  "priority": {
                    "type": "string",
                    "enum": [
                      "low",
                      "medium",
                      "high",
                      "urgent"
                    ]
                  },
                  "attachmentRule": {
                    "type": "string",
                    "enum": [
                      "compulsory",
                      "optional",
                      "not_required"
                    ]
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Task updated successfully"
          },
          "403": {
            "description": "Sales Manager can only edit tasks they created"
          }
        }
      },
      "delete": {
        "tags": [
          "Tasks"
        ],
        "summary": "Delete Task (Admin, Sales Manager for team)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Task deleted successfully"
          }
        }
      }
    },
    "/api/tasks/{id}/status": {
      "put": {
        "tags": [
          "Tasks"
        ],
        "summary": "Update Task Status (pending / in_progress / completed / delayed / cancelled)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "status"
                ],
                "properties": {
                  "status": {
                    "type": "string",
                    "enum": [
                      "pending",
                      "in_progress",
                      "completed",
                      "delayed",
                      "cancelled"
                    ],
                    "example": "in_progress"
                  },
                  "remarks": {
                    "type": "string",
                    "example": "Started working on proposal"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Status updated successfully"
          },
          "403": {
            "description": "Sales Executives cannot cancel tasks"
          }
        }
      }
    },
    "/api/tasks/{id}/complete": {
      "put": {
        "tags": [
          "Tasks"
        ],
        "summary": "Complete Task (Enforces compulsory attachment proof and auto-checks on-time vs delayed)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "multipart/form-data": {
              "schema": {
                "type": "object",
                "properties": {
                  "proofFile": {
                    "type": "string",
                    "format": "binary",
                    "description": "Upload proof file attachment"
                  },
                  "completionRemarks": {
                    "type": "string",
                    "example": "Signed agreement attached"
                  }
                }
              }
            },
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "proofFile": {
                    "type": "string",
                    "example": "/uploads/task-proof/signed_mom.pdf"
                  },
                  "completionRemarks": {
                    "type": "string",
                    "example": "Signed agreement attached"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Task completed successfully (auto sets isOnTime and completionDate)"
          },
          "400": {
            "description": "Proof attachment is required if attachmentRule is compulsory"
          }
        }
      }
    },
    "/api/tasks/{id}/cancel": {
      "put": {
        "tags": [
          "Tasks"
        ],
        "summary": "Cancel Task (Admin, Sales Manager for team)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "remarks": {
                    "type": "string",
                    "example": "Client cancelled demo meeting"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Task marked as cancelled"
          },
          "403": {
            "description": "Forbidden (Sales Executives cannot cancel)"
          }
        }
      }
    },
    "/api/tasks/{id}/remarks": {
      "post": {
        "tags": [
          "Tasks"
        ],
        "summary": "Add Remark to Task",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "text"
                ],
                "properties": {
                  "text": {
                    "type": "string",
                    "example": "Meeting rescheduled to 4 PM"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Remark added"
          }
        }
      }
    },
    "/api/tasks/{id}/attachments": {
      "post": {
        "tags": [
          "Tasks"
        ],
        "summary": "Upload Attachment to Task",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "multipart/form-data": {
              "schema": {
                "type": "object",
                "properties": {
                  "file": {
                    "type": "string",
                    "format": "binary"
                  }
                }
              }
            },
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "fileUrl": {
                    "type": "string",
                    "example": "/uploads/task-proof/file.pdf"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Attachment added"
          }
        }
      }
    },
    "/api/tasks/camera-upload": {
      "post": {
        "tags": [
          "Tasks"
        ],
        "summary": "Standalone Camera Photo Upload directly to Cloudinary",
        "description": "Upload a live captured photo from device camera directly to Cloudinary (folder: niltone/task-proof/camera). Supports Base64 data URI or multipart file.",
        "requestBody": {
          "content": {
            "multipart/form-data": {
              "schema": {
                "type": "object",
                "properties": {
                  "cameraPhoto": {
                    "type": "string",
                    "format": "binary",
                    "description": "Photo captured from device camera"
                  },
                  "latitude": {
                    "type": "number",
                    "example": 21.1702
                  },
                  "longitude": {
                    "type": "number",
                    "example": 72.8311
                  },
                  "address": {
                    "type": "string",
                    "example": "Surat, Gujarat"
                  }
                }
              }
            },
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "cameraPhoto"
                ],
                "properties": {
                  "cameraPhoto": {
                    "type": "string",
                    "example": "data:image/jpeg;base64,/9j/4AAQSkZJRg...",
                    "description": "Base64 data URI or raw base64 string"
                  },
                  "capturedAt": {
                    "type": "string",
                    "format": "date-time"
                  },
                  "location": {
                    "type": "object",
                    "properties": {
                      "latitude": {
                        "type": "number",
                        "example": 21.1702
                      },
                      "longitude": {
                        "type": "number",
                        "example": 72.8311
                      },
                      "address": {
                        "type": "string",
                        "example": "Ring Road, Surat"
                      }
                    }
                  },
                  "deviceInfo": {
                    "type": "string",
                    "example": "Chrome 120 / Android 14"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Camera photo uploaded to Cloudinary successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Camera photo uploaded to Cloudinary successfully"
                    },
                    "sourceType": {
                      "type": "string",
                      "example": "camera"
                    },
                    "storage": {
                      "type": "string",
                      "example": "cloudinary"
                    },
                    "fileUrl": {
                      "type": "string",
                      "example": "https://res.cloudinary.com/djn7ivlo7/image/upload/v1725960000/niltone/task-proof/camera/camera_photo_1725960000.jpg"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "No camera photo provided"
          }
        }
      }
    },
    "/api/tasks/{id}/camera-proof": {
      "post": {
        "tags": [
          "Tasks"
        ],
        "summary": "Attach Camera Photo Proof directly to Task and store in Cloudinary",
        "description": "Upload a live camera photo, store in Cloudinary, and attach to the task attachments array with sourceType: camera.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "multipart/form-data": {
              "schema": {
                "type": "object",
                "properties": {
                  "cameraPhoto": {
                    "type": "string",
                    "format": "binary",
                    "description": "Live camera capture"
                  },
                  "remark": {
                    "type": "string",
                    "example": "Client site photo"
                  }
                }
              }
            },
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "cameraPhoto"
                ],
                "properties": {
                  "cameraPhoto": {
                    "type": "string",
                    "example": "data:image/jpeg;base64,..."
                  },
                  "remark": {
                    "type": "string",
                    "example": "Client site photo"
                  },
                  "location": {
                    "type": "object",
                    "properties": {
                      "latitude": {
                        "type": "number"
                      },
                      "longitude": {
                        "type": "number"
                      },
                      "address": {
                        "type": "string"
                      }
                    }
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Camera proof attached to task and stored in Cloudinary successfully"
          },
          "400": {
            "description": "No camera photo provided"
          },
          "403": {
            "description": "Forbidden"
          },
          "404": {
            "description": "Task not found"
          }
        }
      }
    },
    "/api/task-frequency/config": {
      "post": {
        "tags": [
          "Task Frequency & Recurring"
        ],
        "summary": "Set Frequency Rules Configuration (Admin only)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "title",
                  "frequencyType",
                  "taskTemplate"
                ],
                "properties": {
                  "title": {
                    "type": "string",
                    "example": "Weekly Sales Pipeline Review"
                  },
                  "frequencyType": {
                    "type": "string",
                    "enum": [
                      "daily",
                      "weekly",
                      "fortnight",
                      "fortnightly",
                      "monthly",
                      "quarterly",
                      "yearly",
                      "fourth_quarterly",
                      "custom"
                    ],
                    "example": "weekly"
                  },
                  "offConfig": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "taskTemplate": {
                    "type": "object",
                    "required": [
                      "title",
                      "assignedTo",
                      "assignedBy"
                    ],
                    "properties": {
                      "title": {
                        "type": "string",
                        "example": "Conduct Weekly Pipeline Review"
                      },
                      "description": {
                        "type": "string"
                      },
                      "priority": {
                        "type": "string",
                        "enum": [
                          "low",
                          "medium",
                          "high",
                          "urgent"
                        ],
                        "default": "medium"
                      },
                      "attachmentRule": {
                        "type": "string",
                        "enum": [
                          "compulsory",
                          "optional",
                          "not_required"
                        ],
                        "default": "optional"
                      },
                      "assignedTo": {
                        "type": "string"
                      },
                      "assignedBy": {
                        "type": "string"
                      }
                    }
                  },
                  "taskRule": {
                    "type": "string",
                    "enum": [
                      "move_to_next_working_day",
                      "remain",
                      "revise_as_configured"
                    ],
                    "default": "move_to_next_working_day"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Frequency rule configured successfully"
          }
        }
      }
    },
    "/api/task-frequency/trigger-run": {
      "post": {
        "tags": [
          "Task Frequency & Recurring"
        ],
        "summary": "Trigger Recurring Task Generator (Admin only)",
        "responses": {
          "200": {
            "description": "Recurring tasks generated"
          }
        }
      }
    },
    "/api/holidays/reminder/status": {
      "get": {
        "tags": [
          "Holidays"
        ],
        "summary": "Check Annual Holiday Planning Reminder Status (December Last Week Popup)",
        "description": "Checks if current date is in the last week of December (Dec 25 - Dec 31) and if popup has not been dismissed for today. Returns popup content with Title: \"Set Your Holidays\", Message, and buttons \"Create Today\" & \"Later\". Supports ?simulateDate=YYYY-MM-DD for testing/simulation.",
        "parameters": [
          {
            "name": "simulateDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date-time"
            },
            "description": "Simulate date for testing (e.g. 2026-12-28)"
          }
        ],
        "responses": {
          "200": {
            "description": "Reminder status and popup configuration",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean"
                    },
                    "shouldShow": {
                      "type": "boolean",
                      "example": true
                    },
                    "currentYear": {
                      "type": "integer",
                      "example": 2026
                    },
                    "upcomingYear": {
                      "type": "integer",
                      "example": 2027
                    },
                    "popup": {
                      "type": "object",
                      "properties": {
                        "title": {
                          "type": "string",
                          "example": "Set Your Holidays"
                        },
                        "message": {
                          "type": "string",
                          "example": "It's time to set holidays for the upcoming year."
                        },
                        "buttons": {
                          "type": "array",
                          "items": {
                            "type": "object",
                            "properties": {
                              "action": {
                                "type": "string",
                                "example": "CREATE_TODAY"
                              },
                              "label": {
                                "type": "string",
                                "example": "Create Today"
                              }
                            }
                          }
                        }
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
    "/api/holidays/reminder/action": {
      "post": {
        "tags": [
          "Holidays"
        ],
        "summary": "Handle Annual Holiday Reminder Action (\"Create Today\" or \"Later\")",
        "description": "Action \"LATER\" dismisses the popup for the current user for the remainder of today. Action \"CREATE_TODAY\" directs admin to holiday configuration for the upcoming year.",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "action"
                ],
                "properties": {
                  "action": {
                    "type": "string",
                    "enum": [
                      "CREATE_TODAY",
                      "LATER"
                    ],
                    "example": "LATER"
                  },
                  "targetYear": {
                    "type": "integer",
                    "example": 2027
                  },
                  "simulateDate": {
                    "type": "string",
                    "example": "2026-12-28"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Action recorded successfully"
          }
        }
      }
    },
    "/api/holidays": {
      "get": {
        "tags": [
          "Holidays"
        ],
        "summary": "List Holidays (Auto-includes recurring FIXED_YEARLY holidays for requested year)",
        "parameters": [
          {
            "name": "year",
            "in": "query",
            "schema": {
              "type": "integer",
              "example": 2027
            },
            "description": "Year to query (automatically projects FIXED_YEARLY holidays into this year)"
          },
          {
            "name": "month",
            "in": "query",
            "schema": {
              "type": "integer"
            }
          },
          {
            "name": "holidayType",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "ONE_TIME",
                "FIXED_YEARLY"
              ]
            }
          },
          {
            "name": "scope",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "organization",
                "specific_users"
              ]
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of holidays"
          }
        }
      },
      "post": {
        "tags": [
          "Holidays"
        ],
        "summary": "Create Holiday (ONE_TIME or FIXED_YEARLY with duplicate prevention)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "holidayDate",
                  "holidayName"
                ],
                "properties": {
                  "holidayDate": {
                    "type": "string",
                    "format": "date-time",
                    "example": "2026-01-26T00:00:00.000Z"
                  },
                  "holidayName": {
                    "type": "string",
                    "example": "Republic Day"
                  },
                  "holidayType": {
                    "type": "string",
                    "enum": [
                      "ONE_TIME",
                      "FIXED_YEARLY"
                    ],
                    "default": "ONE_TIME",
                    "example": "FIXED_YEARLY"
                  },
                  "description": {
                    "type": "string",
                    "example": "Annual national celebration"
                  },
                  "scope": {
                    "type": "string",
                    "enum": [
                      "organization",
                      "specific_users"
                    ],
                    "default": "organization"
                  },
                  "applicableUsers": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "taskRule": {
                    "type": "string",
                    "enum": [
                      "move_to_next_working_day",
                      "remain",
                      "revise_as_configured"
                    ],
                    "default": "move_to_next_working_day"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Holiday created successfully"
          },
          "400": {
            "description": "Validation error or duplicate fixed yearly holiday"
          }
        }
      }
    },
    "/api/holidays/{id}": {
      "get": {
        "tags": [
          "Holidays"
        ],
        "summary": "Get Holiday by ID",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Holiday details"
          }
        }
      },
      "put": {
        "tags": [
          "Holidays"
        ],
        "summary": "Update Holiday (Admin only)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Holiday updated"
          }
        }
      },
      "delete": {
        "tags": [
          "Holidays"
        ],
        "summary": "Delete Holiday (Admin only)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Holiday deleted"
          }
        }
      }
    },
    "/api/weekly-off": {
      "get": {
        "tags": [
          "Weekly Off"
        ],
        "summary": "List Weekly Off Rules",
        "responses": {
          "200": {
            "description": "List of weekly off configurations"
          }
        }
      },
      "post": {
        "tags": [
          "Weekly Off"
        ],
        "summary": "Create Weekly Off Configuration (Admin only)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "offDays"
                ],
                "properties": {
                  "scope": {
                    "type": "string",
                    "enum": [
                      "organization",
                      "user"
                    ],
                    "default": "organization"
                  },
                  "user": {
                    "type": "string",
                    "description": "User ID if scope is user"
                  },
                  "offDays": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    },
                    "example": [
                      "Sunday"
                    ]
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Weekly off rule created"
          }
        }
      }
    },
    "/api/doer-score/{userId}": {
      "get": {
        "tags": [
          "Doer Score"
        ],
        "summary": "Get Doer Score for a User (Admin=All, Manager=Team, Executive=Self)",
        "parameters": [
          {
            "name": "userId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "period",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "e.g. 2026-09 or all_time"
          },
          {
            "name": "recalculate",
            "in": "query",
            "schema": {
              "type": "boolean"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Doer score breakdown and scoreValue"
          },
          "403": {
            "description": "Forbidden"
          }
        }
      }
    },
    "/api/doer-score/team": {
      "get": {
        "tags": [
          "Doer Score"
        ],
        "summary": "Get Team Doer Scores (Sales Manager only)",
        "parameters": [
          {
            "name": "period",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "recalculate",
            "in": "query",
            "schema": {
              "type": "boolean"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Team doer score leaderboard"
          }
        }
      }
    },
    "/api/doer-score": {
      "get": {
        "tags": [
          "Doer Score"
        ],
        "summary": "Get All User Doer Scores (Admin only)",
        "responses": {
          "200": {
            "description": "All users doer score leaderboard"
          }
        }
      }
    },
    "/api/doer-score/recalculate": {
      "post": {
        "tags": [
          "Doer Score"
        ],
        "summary": "Recalculate Doer Scores for All Users (Admin only / Cron)",
        "responses": {
          "200": {
            "description": "Batch recalculation completed"
          }
        }
      }
    },
    "/api/reports/task-list": {
      "get": {
        "tags": [
          "Reports"
        ],
        "summary": "Task List Report (Faceted summary by status, priority, frequency)",
        "responses": {
          "200": {
            "description": "Aggregated task report"
          }
        }
      }
    },
    "/api/reports/pending": {
      "get": {
        "tags": [
          "Reports"
        ],
        "summary": "Pending Tasks Report (Aging analysis & overdue count)",
        "responses": {
          "200": {
            "description": "Pending tasks aggregation"
          }
        }
      }
    },
    "/api/reports/completed": {
      "get": {
        "tags": [
          "Reports"
        ],
        "summary": "Completed Tasks Report (On-time vs delayed percentage)",
        "responses": {
          "200": {
            "description": "Completed tasks aggregation"
          }
        }
      }
    },
    "/api/reports/delayed": {
      "get": {
        "tags": [
          "Reports"
        ],
        "summary": "Delayed Tasks Report (Overdue duration analysis)",
        "responses": {
          "200": {
            "description": "Delayed tasks aggregation"
          }
        }
      }
    },
    "/api/reports/user-performance": {
      "get": {
        "tags": [
          "Reports"
        ],
        "summary": "User Performance Report (Single aggregation query with completion & on-time rates)",
        "responses": {
          "200": {
            "description": "User performance rankings"
          }
        }
      }
    },
    "/api/reports/doer-score": {
      "get": {
        "tags": [
          "Reports"
        ],
        "summary": "Doer Score Report & Leaderboard",
        "responses": {
          "200": {
            "description": "Doer score report"
          }
        }
      }
    },
    "/api/task-settings": {
      "get": {
        "tags": [
          "Task Settings (Admin)"
        ],
        "summary": "Get Task Settings & Score Formula",
        "responses": {
          "200": {
            "description": "Task settings configuration"
          }
        }
      },
      "put": {
        "tags": [
          "Task Settings (Admin)"
        ],
        "summary": "Update Task Settings & Score Formula Weights (Admin only)",
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "taskTypes": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "priorities": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "statuses": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "attachmentRules": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "scoreFormula": {
                    "type": "object",
                    "properties": {
                      "onTimeWeight": {
                        "type": "number",
                        "example": 100
                      },
                      "delayedWeight": {
                        "type": "number",
                        "example": 50
                      },
                      "pendingPenalty": {
                        "type": "number",
                        "example": 10
                      }
                    }
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Settings updated"
          }
        }
      }
    },
    "/api/notifications": {
      "get": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Get Current User In-App Notifications Feed",
        "parameters": [
          {
            "name": "isRead",
            "in": "query",
            "schema": {
              "type": "boolean"
            }
          },
          {
            "name": "typeKey",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of notifications for user"
          }
        }
      },
      "delete": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Clear All Notifications for Current User",
        "responses": {
          "200": {
            "description": "All notifications deleted"
          }
        }
      }
    },
    "/api/notifications/unread-count": {
      "get": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Get Unread Notification Count (Badge)",
        "responses": {
          "200": {
            "description": "Unread badge count",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "unreadCount": {
                      "type": "integer",
                      "example": 3
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/notifications/mark-all-read": {
      "put": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Mark All Notifications as Read for Current User",
        "responses": {
          "200": {
            "description": "All notifications marked as read"
          }
        }
      }
    },
    "/api/notifications/{id}/read": {
      "put": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Mark Notification as Read",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Notification marked as read"
          },
          "404": {
            "description": "Notification not found"
          }
        }
      }
    },
    "/api/notifications/{id}": {
      "delete": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Delete Single Notification",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Notification deleted"
          },
          "404": {
            "description": "Notification not found"
          }
        }
      }
    },
    "/api/leads": {
      "get": {
        "tags": [
          "CRM - Leads & Customers"
        ],
        "summary": "Get all Leads / Customers (with stage & area filtering)",
        "responses": {
          "200": {
            "description": "List of leads returned successfully"
          }
        }
      },
      "post": {
        "tags": [
          "CRM - Leads & Customers"
        ],
        "summary": "Create a new Lead (auto-triggers area-based assignment)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "companyName",
                  "mobile",
                  "city",
                  "productRequirement"
                ],
                "properties": {
                  "companyName": {
                    "type": "string",
                    "example": "Apex Precision Engineering Ltd"
                  },
                  "mobile": {
                    "type": "string",
                    "example": "9876543210"
                  },
                  "email": {
                    "type": "string",
                    "example": "contact@apex.com"
                  },
                  "city": {
                    "type": "string",
                    "example": "Delhi"
                  },
                  "area": {
                    "type": "string",
                    "description": "Area ObjectId or Area name"
                  },
                  "productRequirement": {
                    "type": "string",
                    "example": "50,000 units fasteners"
                  },
                  "latitude": {
                    "type": "number",
                    "example": 28.6139
                  },
                  "longitude": {
                    "type": "number",
                    "example": 77.209
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Lead created successfully"
          }
        }
      }
    },
    "/api/leads/{id}": {
      "get": {
        "tags": [
          "CRM - Leads & Customers"
        ],
        "summary": "Get single Lead / Customer by ID (complete 9-section details)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Lead MongoDB ObjectId or customerId (e.g. CUST-xxx)"
          }
        ],
        "responses": {
          "200": {
            "description": "Lead details retrieved successfully"
          },
          "404": {
            "description": "Lead / Customer not found"
          }
        }
      },
      "put": {
        "tags": [
          "CRM - Leads & Customers"
        ],
        "summary": "Update Lead / Customer details",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Lead MongoDB ObjectId or customerId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "companyName": {
                    "type": "string",
                    "example": "Apex Precision Engineering Ltd"
                  },
                  "mobile": {
                    "type": "string",
                    "example": "9876543210"
                  },
                  "email": {
                    "type": "string",
                    "example": "contact@apex.com"
                  },
                  "country": {
                    "type": "string",
                    "example": "India"
                  },
                  "city": {
                    "type": "string",
                    "example": "Delhi"
                  },
                  "area": {
                    "type": "string",
                    "description": "Area ObjectId or Area name"
                  },
                  "productRequirement": {
                    "type": "string",
                    "example": "50,000 units fasteners"
                  },
                  "source": {
                    "type": "string",
                    "example": "Website"
                  },
                  "status": {
                    "type": "string",
                    "enum": ["Active", "Won", "Lost", "Inactive"],
                    "example": "Active"
                  },
                  "stage": {
                    "type": "string",
                    "example": "Qualified"
                  },
                  "jointRemarks": {
                    "type": "string",
                    "example": "Co-handled with regional lead"
                  },
                  "latitude": {
                    "type": "number",
                    "example": 28.6139
                  },
                  "longitude": {
                    "type": "number",
                    "example": 77.209
                  },
                  "contactPersons": {
                    "type": "array",
                    "items": {
                      "type": "object",
                      "properties": {
                        "name": {
                          "type": "string",
                          "example": "John Doe"
                        },
                        "designation": {
                          "type": "string",
                          "example": "Purchasing Manager"
                        },
                        "mobile": {
                          "type": "string",
                          "example": "9876543210"
                        },
                        "email": {
                          "type": "string",
                          "example": "john@apex.com"
                        },
                        "isPrimary": {
                          "type": "boolean",
                          "example": true
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Lead updated successfully"
          },
          "400": {
            "description": "Invalid input"
          },
          "404": {
            "description": "Lead not found"
          }
        }
      },
      "patch": {
        "tags": [
          "CRM - Leads & Customers"
        ],
        "summary": "Partially Update Lead / Customer details",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Lead MongoDB ObjectId or customerId"
          }
        ],
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Lead partially updated successfully"
          },
          "404": {
            "description": "Lead not found"
          }
        }
      },
      "delete": {
        "tags": [
          "CRM - Leads & Customers"
        ],
        "summary": "Delete Lead / Customer (cascades cleanup of follow-ups, quotes, history; ?force=true for orders)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "force",
            "in": "query",
            "schema": {
              "type": "boolean",
              "example": false
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Lead deleted successfully"
          },
          "400": {
            "description": "Cannot delete lead with active orders without force=true"
          },
          "404": {
            "description": "Lead not found"
          }
        }
      }
    },
    "/api/leads/{leadId}/conversion-status": {
      "get": {
        "tags": [
          "CRM - Leads & Customers"
        ],
        "summary": "Get Lead Conversion Status & Lifecycle Linkages",
        "description": "Returns linked Customer master record, converted Quotations, and converted Sales Orders for a Lead.",
        "parameters": [
          {
            "name": "leadId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Lead conversion status returned successfully"
          },
          "404": {
            "description": "Lead not found"
          }
        }
      }
    },
    "/api/leads/{id}/convert": {
      "post": {
        "tags": [
          "CRM - Leads & Customers"
        ],
        "summary": "Convert Lead directly into Customer Master",
        "description": "Creates a Customer record referencing originatingLeadId and sets convertedCustomerId on Lead.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "201": {
            "description": "Lead converted to Customer successfully"
          },
          "400": {
            "description": "Lead already converted"
          },
          "404": {
            "description": "Lead not found"
          }
        }
      }
    },
    "/api/leads/{id}/status": {
      "patch": {
        "tags": [
          "CRM - Leads & Customers"
        ],
        "summary": "Update Lead Pipeline Stage (Requires MANDATORY remark & creates follow-up atomically)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "stage",
                  "remark"
                ],
                "properties": {
                  "stage": {
                    "type": "string",
                    "example": "Qualified"
                  },
                  "remark": {
                    "type": "string",
                    "example": "Budget and technical specs confirmed with client"
                  },
                  "follow_up_type": {
                    "type": "string",
                    "enum": [
                      "Call",
                      "SMS",
                      "WhatsApp",
                      "Personal Meeting",
                      "Online Meeting",
                      "LinkedIn",
                      "Email",
                      "Other"
                    ],
                    "example": "Call"
                  },
                  "latitude": {
                    "type": "number",
                    "example": 28.6139
                  },
                  "longitude": {
                    "type": "number",
                    "example": 77.209
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Stage updated and follow-up logged"
          }
        }
      }
    },
    "/api/followups": {
      "get": {
        "tags": [
          "CRM - Follow-ups"
        ],
        "summary": "Get follow-ups (?view=date or ?view=stage supported)",
        "parameters": [
          {
            "name": "view",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "date",
                "stage"
              ]
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Follow-ups list returned"
          }
        }
      },
      "post": {
        "tags": [
          "CRM - Follow-ups"
        ],
        "summary": "Log Follow-up with GPS coordinates and offline capture support",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "customer_id",
                  "follow_up_type",
                  "latitude",
                  "longitude"
                ],
                "properties": {
                  "customer_id": {
                    "type": "string"
                  },
                  "follow_up_type": {
                    "type": "string",
                    "enum": [
                      "Call",
                      "SMS",
                      "WhatsApp",
                      "Personal Meeting",
                      "Online Meeting",
                      "LinkedIn",
                      "Email",
                      "Other"
                    ]
                  },
                  "remarks": {
                    "type": "string",
                    "example": "Discussed quotation timeline"
                  },
                  "outcome": {
                    "type": "string",
                    "example": "Client ready to order"
                  },
                  "next_follow_up_date": {
                    "type": "string",
                    "format": "date-time"
                  },
                  "latitude": {
                    "type": "number",
                    "example": 28.6139
                  },
                  "longitude": {
                    "type": "number",
                    "example": 77.209
                  },
                  "offline_captured": {
                    "type": "boolean",
                    "example": false
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Follow-up logged successfully"
          }
        }
      }
    },
    "/api/samples": {
      "get": {
        "tags": [
          "CRM - Samples"
        ],
        "summary": "Get all Sample Requests (filter by customer_id or status)",
        "parameters": [
          {
            "name": "customer_id",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "Requested",
                "Dispatched",
                "Delivered",
                "Done",
                "Rejected"
              ]
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Samples list"
          }
        }
      },
      "post": {
        "tags": [
          "CRM - Samples"
        ],
        "summary": "Create a new Sample Request (items & dispatch details)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "customer_id",
                  "items"
                ],
                "properties": {
                  "customer_id": {
                    "type": "string"
                  },
                  "items": {
                    "type": "array",
                    "items": {
                      "type": "object",
                      "required": [
                        "product"
                      ],
                      "properties": {
                        "product": {
                          "type": "string",
                          "example": "Fastener Sample M10"
                        },
                        "quantity": {
                          "type": "number",
                          "example": 5
                        },
                        "specification": {
                          "type": "string",
                          "example": "Coated Zinc"
                        },
                        "notes": {
                          "type": "string"
                        }
                      }
                    }
                  },
                  "notes": {
                    "type": "string"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Sample request created"
          }
        }
      }
    },
    "/api/samples/{id}": {
      "get": {
        "tags": [
          "CRM - Samples"
        ],
        "summary": "Get Sample Request by ID or sample_no",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Sample details"
          },
          "404": {
            "description": "Sample not found"
          }
        }
      },
      "put": {
        "tags": [
          "CRM - Samples"
        ],
        "summary": "Direct update Sample Request (items, notes, courier details)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "items": {
                    "type": "array"
                  },
                  "notes": {
                    "type": "string"
                  },
                  "dispatch_details": {
                    "type": "object"
                  },
                  "feedback": {
                    "type": "string"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Sample updated successfully"
          },
          "404": {
            "description": "Sample not found"
          }
        }
      },
      "delete": {
        "tags": [
          "CRM - Samples"
        ],
        "summary": "Delete Sample Request",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Sample deleted successfully"
          },
          "404": {
            "description": "Sample not found"
          }
        }
      }
    },
    "/api/orders": {
      "get": {
        "tags": [
          "CRM - Orders"
        ],
        "summary": "Get Orders (Enforces sales visibility rule: executive sees only their own orders)",
        "responses": {
          "200": {
            "description": "Orders list"
          }
        }
      },
      "post": {
        "tags": [
          "CRM - Orders"
        ],
        "summary": "Create Order (Expected Delivery Date & Payment Terms are strictly mandatory)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "converted_from_quotation_id",
                  "expected_delivery_date",
                  "payment_terms"
                ],
                "properties": {
                  "converted_from_quotation_id": {
                    "type": "string"
                  },
                  "expected_delivery_date": {
                    "type": "string",
                    "format": "date-time"
                  },
                  "payment_terms": {
                    "type": "string",
                    "example": "50% Advance, 50% on Dispatch"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Order created"
          }
        }
      }
    },
    "/api/orders/{id}/confirm": {
      "post": {
        "tags": [
          "CRM - Orders"
        ],
        "summary": "Confirm Order (Auto-updates stage to Order Confirmed and triggers ERP production webhook push)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Order confirmed and pushed to ERP"
          }
        }
      }
    },
    "/api/orders/{id}/dispatch": {
      "patch": {
        "tags": [
          "CRM - Orders"
        ],
        "summary": "Mark Material Dispatched (Unlocks Invoice Generation)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Material marked dispatched"
          }
        }
      }
    },
    "/api/invoices": {
      "get": {
        "tags": [
          "CRM - Invoices & Payments"
        ],
        "summary": "Get all invoices",
        "responses": {
          "200": {
            "description": "Invoices list"
          }
        }
      },
      "post": {
        "tags": [
          "CRM - Invoices & Payments"
        ],
        "summary": "Generate Invoice (Allowed ONLY AFTER Material Dispatch; auto-fetches payment terms from Order)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "order_id"
                ],
                "properties": {
                  "order_id": {
                    "type": "string"
                  },
                  "due_date": {
                    "type": "string",
                    "format": "date-time"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Invoice generated"
          }
        }
      }
    },
    "/api/payments": {
      "get": {
        "tags": [
          "CRM - Invoices & Payments"
        ],
        "summary": "Payment Collection Screen (Displays customer terms, total, paid, and pending balances)",
        "responses": {
          "200": {
            "description": "Payment screen data"
          }
        }
      }
    },
    "/api/payments/{id}/collect": {
      "post": {
        "tags": [
          "CRM - Invoices & Payments"
        ],
        "summary": "Record Payment Transaction and update invoice balance",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "amount"
                ],
                "properties": {
                  "amount": {
                    "type": "number",
                    "example": 20000
                  },
                  "payment_mode": {
                    "type": "string",
                    "example": "Bank Transfer"
                  },
                  "reference_no": {
                    "type": "string",
                    "example": "UTR12345678"
                  },
                  "note": {
                    "type": "string",
                    "example": "Received via NEFT"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Payment collected successfully"
          }
        }
      }
    },
    "/api/quality-calls": {
      "post": {
        "tags": [
          "CRM - Customer Service & Quality"
        ],
        "summary": "Log Post-Dispatch Quality Call (Happy Call -> Feedback vs Rejected -> Complaint & Ticket)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "order_id",
                  "quality_ok",
                  "quantity_ok"
                ],
                "properties": {
                  "order_id": {
                    "type": "string"
                  },
                  "quality_ok": {
                    "type": "boolean",
                    "example": true
                  },
                  "quantity_ok": {
                    "type": "boolean",
                    "example": true
                  },
                  "feedback_remarks": {
                    "type": "string",
                    "example": "Checked on arrival, perfect"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Quality call logged"
          }
        }
      }
    },
    "/api/tickets/{id}/log": {
      "post": {
        "tags": [
          "CRM - Tickets & Subtasks"
        ],
        "summary": "Add Log Entry into Ticket timeline over time",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "note"
                ],
                "properties": {
                  "note": {
                    "type": "string",
                    "example": "Investigated factory run batch"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Log added to ticket"
          }
        }
      }
    },
    "/api/tickets/{id}/subtasks": {
      "post": {
        "tags": [
          "CRM - Tickets & Subtasks"
        ],
        "summary": "Add Internal CRM Subtask under Ticket",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "title"
                ],
                "properties": {
                  "title": {
                    "type": "string",
                    "example": "Send 50 replacement pieces"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Subtask added"
          }
        }
      }
    },
    "/api/tickets/{id}/close": {
      "patch": {
        "tags": [
          "CRM - Tickets & Subtasks"
        ],
        "summary": "Close Ticket via Customer Feedback (Satisfied = Closed, Not Satisfied = Escalated)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "customer_satisfied"
                ],
                "properties": {
                  "customer_satisfied": {
                    "type": "boolean",
                    "example": true
                  },
                  "feedback_remarks": {
                    "type": "string",
                    "example": "Customer verified replacement"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Ticket status updated"
          }
        }
      }
    },
    "/api/material-rejections": {
      "get": {
        "tags": [
          "CRM - Material Rejections"
        ],
        "summary": "Get all material rejection logs across stages",
        "responses": {
          "200": {
            "description": "Rejection logs returned"
          }
        }
      },
      "post": {
        "tags": [
          "CRM - Material Rejections"
        ],
        "summary": "Log Material Rejection at any stage (Customer / Sales Manager / Production Manager)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "order_id",
                  "stage",
                  "rejected_by_type",
                  "reason"
                ],
                "properties": {
                  "order_id": {
                    "type": "string"
                  },
                  "stage": {
                    "type": "string",
                    "example": "Production"
                  },
                  "rejected_by_type": {
                    "type": "string",
                    "enum": [
                      "Customer",
                      "Sales Manager",
                      "Production Manager"
                    ]
                  },
                  "reason": {
                    "type": "string",
                    "example": "Coating thickness out of tolerance"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Rejection logged"
          }
        }
      }
    },
    "/api/customers/{id}/history": {
      "get": {
        "tags": [
          "CRM - Customer Journey & History"
        ],
        "summary": "Get Full Chronological Customer Journey Timeline",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Chronological timeline of all customer events"
          }
        }
      }
    },
    "/api/users/{id}/history": {
      "get": {
        "tags": [
          "CRM - Customer Journey & History"
        ],
        "summary": "Get All Activities Logged by a Specific User across all customers",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "User activity history log"
          }
        }
      }
    },
    "/api/crm-reports/leads": {
      "get": {
        "tags": [
          "CRM - Reports"
        ],
        "summary": "Leads Analytical Report (Conversion rate, stage and source breakdowns)",
        "responses": {
          "200": {
            "description": "Leads report data"
          }
        }
      }
    },
    "/api/crm-reports/sales": {
      "get": {
        "tags": [
          "CRM - Reports"
        ],
        "summary": "Sales & Revenue Report (Confirmed orders, average order value, conversion rate)",
        "responses": {
          "200": {
            "description": "Sales report data"
          }
        }
      }
    },
    "/api/crm-reports/quotations": {
      "get": {
        "tags": [
          "CRM - Reports"
        ],
        "summary": "Quotations Report (Quoted vs approved value, approval rate)",
        "responses": {
          "200": {
            "description": "Quotations report data"
          }
        }
      }
    },
    "/api/crm-reports/orders": {
      "get": {
        "tags": [
          "CRM - Reports"
        ],
        "summary": "Orders & Production Milestones Report",
        "responses": {
          "200": {
            "description": "Orders report data"
          }
        }
      }
    },
    "/api/crm-reports/payments": {
      "get": {
        "tags": [
          "CRM - Reports"
        ],
        "summary": "Payments & Collection Efficiency Report",
        "responses": {
          "200": {
            "description": "Payments report data"
          }
        }
      }
    },
    "/api/crm-reports/service": {
      "get": {
        "tags": [
          "CRM - Reports"
        ],
        "summary": "Customer Service & Quality Resolution Report",
        "responses": {
          "200": {
            "description": "Service report data"
          }
        }
      }
    },
    "/api/areas": {
      "get": {
        "tags": [
          "CRM - Masters & Areas"
        ],
        "summary": "Get All Active Areas (Territories)",
        "responses": {
          "200": {
            "description": "List of areas with assigned sales managers and executives",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "number",
                      "example": 5
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/Area"
                      }
                    }
                  }
                }
              }
            }
          }
        }
      },
      "post": {
        "tags": [
          "CRM - Masters & Areas"
        ],
        "summary": "Create New Area / Territory",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "area_name",
                  "city"
                ],
                "properties": {
                  "area_name": {
                    "type": "string",
                    "example": "Surat Central"
                  },
                  "city": {
                    "type": "string",
                    "example": "Surat"
                  },
                  "state": {
                    "type": "string",
                    "example": "Gujarat"
                  },
                  "country": {
                    "type": "string",
                    "example": "India"
                  },
                  "pincode": {
                    "type": "string",
                    "example": "395003"
                  },
                  "assigned_sales_manager": {
                    "type": "string",
                    "example": "6aa89f1023ad12b9c9f01201",
                    "description": "User ID of Sales Manager (optional)"
                  },
                  "assigned_executives": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    },
                    "example": [
                      "6aa89f1023ad12b9c9f01202"
                    ],
                    "description": "Array of User IDs for Sales Executives (optional)"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Area created successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Area created successfully"
                    },
                    "data": {
                      "$ref": "#/components/schemas/Area"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Validation error or duplicate area"
          }
        }
      }
    },
    "/api/areas/{id}/assign": {
      "post": {
        "tags": [
          "CRM - Masters & Areas"
        ],
        "summary": "Assign Sales Manager and Executives to an Area",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Area MongoDB _id"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "assigned_sales_manager": {
                    "type": "string",
                    "example": "6aa89f1023ad12b9c9f01201"
                  },
                  "assigned_executives": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    },
                    "example": [
                      "6aa89f1023ad12b9c9f01202"
                    ]
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Area team assigned successfully"
          },
          "404": {
            "description": "Area not found"
          }
        }
      }
    },
    "/api/crm/roles": {
      "get": {
        "tags": [
          "CRM - Masters & Areas"
        ],
        "summary": "Get CRM Roles & Configured Permissions",
        "responses": {
          "200": {
            "description": "List of CRM roles with their permissions"
          }
        }
      }
    },
    "/api/crm/permissions": {
      "get": {
        "tags": [
          "CRM - Masters & Areas"
        ],
        "summary": "Get All Supported CRM Permissions",
        "responses": {
          "200": {
            "description": "List of all granular CRM permissions"
          }
        }
      }
    },
    "/api/notifications/send": {
      "post": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Send Notification (Centralized Notification Engine)",
        "description": "Dispatches notifications across configured channels (IN_APP, WHATSAPP, SMS, EMAIL) with template token substitution, role fan-out, and 24h deduplication.",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/SendNotificationRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Notification processed and dispatched"
          },
          "400": {
            "description": "Bad request"
          }
        }
      }
    },
    "/api/notifications/types": {
      "get": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Get All Notification Types (Type Master Catalog)",
        "description": "Returns the 14 dynamic notification types with configurable channels, recipient roles, templates, and active flags.",
        "responses": {
          "200": {
            "description": "List of notification types",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer",
                      "example": 14
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/NotificationTypeMaster"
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
    "/api/notifications/types/{typeKey}": {
      "put": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Update Notification Type Configuration (Admin)",
        "parameters": [
          {
            "name": "typeKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string",
              "example": "NEW_CUSTOMER_ORDER"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "name": {
                    "type": "string"
                  },
                  "description": {
                    "type": "string"
                  },
                  "defaultChannels": {
                    "type": "array",
                    "items": {
                      "type": "string",
                      "enum": [
                        "IN_APP",
                        "WHATSAPP",
                        "SMS",
                        "EMAIL"
                      ]
                    }
                  },
                  "recipientRoles": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "titleTemplate": {
                    "type": "string"
                  },
                  "messageTemplate": {
                    "type": "string"
                  },
                  "isActive": {
                    "type": "boolean"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Notification type updated successfully"
          },
          "404": {
            "description": "Notification type not found"
          }
        }
      }
    },
    "/api/notifications/failed": {
      "get": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Get Failed Deliveries (Admin)",
        "description": "Lists all notifications that failed or exceeded max retries.",
        "parameters": [
          {
            "name": "channel",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated failed notification logs"
          }
        }
      }
    },
    "/api/notifications/{id}/retry": {
      "post": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Retry Failed Notification (Admin)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Notification retry processed"
          },
          "404": {
            "description": "Notification not found"
          }
        }
      }
    },
    "/api/notifications/daily-summary": {
      "post": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Trigger Daily Production Summary Digest",
        "description": "Calculates today live metrics (inward pcs, coating runs, QC pass rate, dispatches) and dispatches the DAILY_PRODUCTION_SUMMARY notification.",
        "responses": {
          "200": {
            "description": "Daily summary generated and dispatched"
          }
        }
      }
    },
    "/api/notifications/export": {
      "get": {
        "tags": [
          "Notification Management (Module 30)"
        ],
        "summary": "Export Notification Delivery Logs (Admin)",
        "parameters": [
          {
            "name": "fromDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "toDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "channel",
            "in": "query",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Delivery log records"
          }
        }
      }
    },
    "/api/plant-master": {
      "post": {
        "tags": [
          "Plant Master"
        ],
        "summary": "Create New Plant / Unit Entry (Admin Only)",
        "description": "Registers a physical manufacturing facility. plantCode and plantNumber must be unique and are immutable once created.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreatePlantMasterRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Plant created successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Plant 'UNIT4' created successfully"
                    },
                    "data": {
                      "$ref": "#/components/schemas/PlantMaster"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Validation error or duplicate plantCode / plantNumber"
          },
          "403": {
            "description": "Forbidden: Admin role required"
          }
        }
      },
      "get": {
        "tags": [
          "Plant Master"
        ],
        "summary": "List All Plants (with Filter, Search & Pagination)",
        "description": "Returns all plants across statuses (ACTIVE/INACTIVE) for administration.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "ACTIVE",
                "INACTIVE"
              ]
            },
            "description": "Filter by status"
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search across plantCode, plantName, or plantLocation"
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 50
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated plant list",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer",
                      "example": 3
                    },
                    "total": {
                      "type": "integer",
                      "example": 3
                    },
                    "currentPage": {
                      "type": "integer",
                      "example": 1
                    },
                    "totalPages": {
                      "type": "integer",
                      "example": 1
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/PlantMaster"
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
    "/api/plant-master/active": {
      "get": {
        "tags": [
          "Plant Master"
        ],
        "summary": "Active Plants Only (Consumed by Dropdowns Across Modules)",
        "description": "Returns strictly ACTIVE plants sorted by plantNumber. This is the primary endpoint consumed by Production Planning, Material Receiving, Basket/Trolley, and User Role unit selectors.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "List of currently active plants",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer",
                      "example": 3
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "plantCode": {
                            "type": "string",
                            "example": "UNIT1"
                          },
                          "plantNumber": {
                            "type": "integer",
                            "example": 1
                          },
                          "plantName": {
                            "type": "string",
                            "example": "Unit 1 - Main Production"
                          },
                          "plantLocation": {
                            "type": "string",
                            "example": "Plot 12, GIDC Pandesara, Surat"
                          },
                          "status": {
                            "type": "string",
                            "example": "ACTIVE"
                          }
                        }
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
    "/api/plant-master/{id}": {
      "get": {
        "tags": [
          "Plant Master"
        ],
        "summary": "Get Plant Details by ID or Plant Code",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "example": "UNIT1",
            "description": "MongoDB ObjectId or plantCode (e.g. UNIT1)"
          }
        ],
        "responses": {
          "200": {
            "description": "Plant details",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/PlantMaster"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Plant not found"
          }
        }
      },
      "put": {
        "tags": [
          "Plant Master"
        ],
        "summary": "Edit Plant Name or Location (plantCode & plantNumber are Immutable)",
        "description": "Allows updating plantName and plantLocation. Any attempt to modify plantCode or plantNumber is strictly rejected.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "example": "UNIT1"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdatePlantMasterRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Plant updated successfully"
          },
          "400": {
            "description": "Attempt to modify plantCode/plantNumber or validation error"
          },
          "403": {
            "description": "Forbidden: Admin role required"
          },
          "404": {
            "description": "Plant not found"
          }
        }
      }
    },
    "/api/plant-master/{id}/activate": {
      "post": {
        "tags": [
          "Plant Master"
        ],
        "summary": "Activate Plant (Sets status = ACTIVE)",
        "description": "Re-enables a plant so it reappears in active dropdown selectors across the system.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "example": "UNIT2"
          }
        ],
        "responses": {
          "200": {
            "description": "Plant activated successfully"
          },
          "403": {
            "description": "Forbidden: Admin role required"
          },
          "404": {
            "description": "Plant not found"
          }
        }
      }
    },
    "/api/plant-master/{id}/deactivate": {
      "post": {
        "tags": [
          "Plant Master"
        ],
        "summary": "Deactivate Plant (Soft-disable, Sets status = INACTIVE)",
        "description": "Deactivates a plant. Removes it from active dropdowns for new transactions, while keeping all historical records intact. There is NO hard delete.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "example": "UNIT2"
          }
        ],
        "responses": {
          "200": {
            "description": "Plant deactivated successfully"
          },
          "403": {
            "description": "Forbidden: Admin role required"
          },
          "404": {
            "description": "Plant not found"
          }
        }
      }
    },
    "/api/customers": {
      "get": {
        "tags": [
          "Customer Management"
        ],
        "summary": "List All Customers (with Search, Filters & Pagination)",
        "parameters": [
          {
            "in": "query",
            "name": "search",
            "schema": {
              "type": "string"
            },
            "description": "Search across customer code, customer name, company name, mobile, email, or GST number"
          },
          {
            "in": "query",
            "name": "status",
            "schema": {
              "type": "string",
              "enum": [
                "Active",
                "Inactive"
              ]
            },
            "description": "Filter by customer status"
          },
          {
            "in": "query",
            "name": "category",
            "schema": {
              "type": "string",
              "enum": [
                "Retail",
                "Wholesale",
                "Corporate",
                "Government",
                "Dealer",
                "Distributor",
                "OEM",
                "Other"
              ]
            },
            "description": "Filter by customer category"
          },
          {
            "in": "query",
            "name": "categoryCode",
            "schema": {
              "type": "string"
            },
            "description": "Filter by category code (e.g. 1, 2, SUB...)"
          },
          {
            "in": "query",
            "name": "city",
            "schema": {
              "type": "string"
            },
            "description": "Filter by billing or delivery city"
          },
          {
            "in": "query",
            "name": "page",
            "schema": {
              "type": "integer",
              "default": 1
            },
            "description": "Page number"
          },
          {
            "in": "query",
            "name": "limit",
            "schema": {
              "type": "integer",
              "default": 10
            },
            "description": "Number of records per page (max 100)"
          },
          {
            "in": "query",
            "name": "sortBy",
            "schema": {
              "type": "string",
              "default": "createdAt"
            }
          },
          {
            "in": "query",
            "name": "sortOrder",
            "schema": {
              "type": "string",
              "enum": [
                "asc",
                "desc"
              ],
              "default": "desc"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated customer list",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "number",
                      "example": 10
                    },
                    "total": {
                      "type": "number",
                      "example": 45
                    },
                    "totalPages": {
                      "type": "number",
                      "example": 5
                    },
                    "currentPage": {
                      "type": "number",
                      "example": 1
                    },
                    "limit": {
                      "type": "number",
                      "example": 10
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/Customer"
                      }
                    }
                  }
                }
              }
            }
          }
        }
      },
      "post": {
        "tags": [
          "Customer Management"
        ],
        "summary": "Create New Customer (Auto-generates Customer Code C-001)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "customerName",
                  "companyName",
                  "billingAddress"
                ],
                "properties": {
                  "customerName": {
                    "type": "string",
                    "example": "Acme Textiles"
                  },
                  "companyName": {
                    "type": "string",
                    "example": "Acme Textiles Pvt Ltd"
                  },
                  "contactPersons": {
                    "type": "array",
                    "items": {
                      "type": "object",
                      "required": [
                        "name",
                        "mobile"
                      ],
                      "properties": {
                        "name": {
                          "type": "string",
                          "example": "Rajesh Sharma"
                        },
                        "mobile": {
                          "type": "string",
                          "example": "9876543210"
                        },
                        "email": {
                          "type": "string",
                          "example": "rajesh@acmetextiles.com"
                        },
                        "designation": {
                          "type": "string",
                          "example": "Procurement Head"
                        },
                        "isPrimary": {
                          "type": "boolean",
                          "example": true
                        }
                      }
                    }
                  },
                  "gstDetails": {
                    "type": "object",
                    "properties": {
                      "gstNumber": {
                        "type": "string",
                        "example": "24AAAAA0000A1Z5"
                      },
                      "panNumber": {
                        "type": "string",
                        "example": "AAAAA0000A"
                      },
                      "legalName": {
                        "type": "string",
                        "example": "Acme Textiles Pvt Ltd"
                      },
                      "tradeName": {
                        "type": "string",
                        "example": "Acme Fabrics"
                      },
                      "gstStatus": {
                        "type": "string",
                        "enum": [
                          "Active",
                          "Cancelled",
                          "Suspended",
                          "Unregistered",
                          "Other"
                        ],
                        "example": "Active"
                      },
                      "registeredState": {
                        "type": "string",
                        "example": "Gujarat"
                      },
                      "stateCode": {
                        "type": "string",
                        "example": "24"
                      }
                    }
                  },
                  "billingAddress": {
                    "type": "object",
                    "required": [
                      "city"
                    ],
                    "properties": {
                      "addressLine1": {
                        "type": "string",
                        "example": "Plot 45, GIDC Pandesara"
                      },
                      "addressLine2": {
                        "type": "string",
                        "example": "Near Water Tank"
                      },
                      "city": {
                        "type": "string",
                        "example": "Surat"
                      },
                      "state": {
                        "type": "string",
                        "example": "Gujarat"
                      },
                      "pincode": {
                        "type": "string",
                        "example": "394221"
                      },
                      "country": {
                        "type": "string",
                        "example": "India"
                      }
                    }
                  },
                  "deliveryAddress": {
                    "type": "object",
                    "properties": {
                      "addressLine1": {
                        "type": "string",
                        "example": "Factory Shed 12"
                      },
                      "city": {
                        "type": "string",
                        "example": "Surat"
                      },
                      "state": {
                        "type": "string",
                        "example": "Gujarat"
                      },
                      "pincode": {
                        "type": "string",
                        "example": "394230"
                      },
                      "country": {
                        "type": "string",
                        "example": "India"
                      },
                      "sameAsBilling": {
                        "type": "boolean",
                        "example": false
                      }
                    }
                  },
                  "category": {
                    "type": "string",
                    "enum": [
                      "Retail",
                      "Wholesale",
                      "Corporate",
                      "Government",
                      "Dealer",
                      "Distributor",
                      "OEM",
                      "Other"
                    ],
                    "example": "Corporate"
                  },
                  "categoryCode": {
                    "type": "string",
                    "example": "1",
                    "description": "Customer Category Code (e.g. 1, 2, SUB...)"
                  },
                  "customerRequirements": {
                    "type": "string",
                    "example": "Industrial yarn dyeing machines supplier"
                  },
                  "specialInstructions": {
                    "type": "string",
                    "example": "Deliver only between 9 AM and 5 PM"
                  },
                  "technicalRequirements": {
                    "type": "string",
                    "example": "415V 3-phase power compatibility"
                  },
                  "qcRequirements": {
                    "type": "string",
                    "example": "Mill test certificate required"
                  },
                  "paymentTerms": {
                    "type": "string",
                    "example": "Net 30"
                  },
                  "status": {
                    "type": "string",
                    "enum": [
                      "Active",
                      "Inactive"
                    ],
                    "default": "Active"
                  },
                  "leadId": {
                    "type": "string",
                    "example": "6aa78c250aa2f4e41aff5d47"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Customer created successfully with unique customerCode",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Customer created successfully with code 'CUST-00001'"
                    },
                    "data": {
                      "$ref": "#/components/schemas/Customer"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Validation error or duplicate GST/mobile"
          }
        }
      }
    },
    "/api/customers/{id}": {
      "get": {
        "tags": [
          "Customer Management"
        ],
        "summary": "Get Customer Details by ID or Customer Code",
        "description": "Fetches full customer details. Accepts MongoDB ObjectId or Customer Code (e.g. CUST-00001).",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            },
            "example": "CUST-00001",
            "description": "MongoDB _id OR customerCode"
          }
        ],
        "responses": {
          "200": {
            "description": "Customer details with linked CRM history summary",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/Customer"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Customer not found"
          }
        }
      },
      "put": {
        "tags": [
          "Customer Management"
        ],
        "summary": "Update Customer Details",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "customerName": {
                    "type": "string",
                    "example": "Acme Textiles Updated"
                  },
                  "companyName": {
                    "type": "string",
                    "example": "Acme Textiles Pvt Ltd"
                  },
                  "contactPersons": {
                    "type": "array",
                    "items": {
                      "$ref": "#/components/schemas/ContactPerson"
                    }
                  },
                  "gstDetails": {
                    "$ref": "#/components/schemas/GSTDetails"
                  },
                  "billingAddress": {
                    "$ref": "#/components/schemas/CustomerAddress"
                  },
                  "deliveryAddress": {
                    "$ref": "#/components/schemas/DeliveryAddress"
                  },
                  "category": {
                    "type": "string",
                    "example": "OEM"
                  },
                  "categoryCode": {
                    "type": "string",
                    "example": "1",
                    "description": "Customer Category Code (e.g. 1, 2, SUB...)"
                  },
                  "technicalRequirements": {
                    "type": "string",
                    "example": "Updated technical specs"
                  },
                  "qcRequirements": {
                    "type": "string",
                    "example": "Updated QC specs"
                  },
                  "paymentTerms": {
                    "type": "string",
                    "example": "Net 45"
                  },
                  "status": {
                    "type": "string",
                    "enum": [
                      "Active",
                      "Inactive"
                    ]
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Customer updated successfully"
          },
          "400": {
            "description": "Validation error or duplicate GST"
          },
          "404": {
            "description": "Customer not found"
          }
        }
      },
      "delete": {
        "tags": [
          "Customer Management"
        ],
        "summary": "Soft Delete / Deactivate Customer",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Customer deactivated / deleted successfully"
          },
          "404": {
            "description": "Customer not found"
          }
        }
      }
    },
    "/api/customers/{id}/status": {
      "patch": {
        "tags": [
          "Customer Management"
        ],
        "summary": "Activate or Deactivate Customer Status",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "status"
                ],
                "properties": {
                  "status": {
                    "type": "string",
                    "enum": [
                      "Active",
                      "Inactive"
                    ],
                    "example": "Inactive"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Customer status updated successfully"
          },
          "400": {
            "description": "Invalid status value"
          },
          "404": {
            "description": "Customer not found"
          }
        }
      }
    },
    "/api/customers/{id}/documents": {
      "post": {
        "tags": [
          "Customer Management"
        ],
        "summary": "Upload Customer Document / Attachment via Cloudinary",
        "description": "Accepts multipart/form-data with file upload. Uploads to Cloudinary and saves URL and metadata in Customer record.",
        "parameters": [
          {
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "multipart/form-data": {
              "schema": {
                "type": "object",
                "required": [
                  "file"
                ],
                "properties": {
                  "file": {
                    "type": "string",
                    "format": "binary",
                    "description": "Document or certificate to upload (PDF, image, doc)"
                  },
                  "documentType": {
                    "type": "string",
                    "enum": [
                      "GST Certificate",
                      "PAN Card",
                      "MSME Certificate",
                      "Company Profile",
                      "Technical Spec",
                      "QC Agreement",
                      "NDA",
                      "PO / Contract",
                      "Other"
                    ],
                    "default": "Other",
                    "example": "GST Certificate"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Document uploaded to Cloudinary and attached to customer"
          },
          "400": {
            "description": "No file provided"
          },
          "404": {
            "description": "Customer not found"
          }
        }
      }
    },
    "/api/customers/from-lead/{leadId}": {
      "post": {
        "tags": [
          "Customer Management"
        ],
        "summary": "Convert CRM Lead into Customer Record (Prevents Duplication)",
        "description": "Converts a CRM Lead into a full Customer record. Copies contact persons, requirements, company info, generates customerCode, and links leadId.",
        "parameters": [
          {
            "in": "path",
            "name": "leadId",
            "required": true,
            "schema": {
              "type": "string"
            },
            "example": "6aa78c250aa2f4e41aff5d47",
            "description": "MongoDB _id of the CRM Lead"
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "category": {
                    "type": "string",
                    "example": "Corporate"
                  },
                  "categoryCode": {
                    "type": "string",
                    "example": "1",
                    "description": "Customer Category Code (e.g. 1, 2, SUB...)"
                  },
                  "paymentTerms": {
                    "type": "string",
                    "example": "Net 30"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Customer already exists for this lead"
          },
          "201": {
            "description": "Lead successfully converted to Customer"
          },
          "404": {
            "description": "CRM Lead not found"
          }
        }
      }
    },
    "/api/quotations": {
      "post": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Create a new quotation in DRAFT status with automatic calculations and QT-00001 number",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateQuotationRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Quotation created successfully in DRAFT status",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Quotation 'QT-00001' created successfully in DRAFT status"
                    },
                    "data": {
                      "$ref": "#/components/schemas/Quotation"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Validation error (invalid items, negative rates, or invalid dates)"
          },
          "404": {
            "description": "Customer not found"
          }
        }
      },
      "get": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "List quotations with search, customer filter, status filter, and pagination",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search by quotationNo, customerName, or code"
          },
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by status (DRAFT, APPROVED, SENT, etc.)"
          },
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by customer ID or customerCode"
          },
          {
            "name": "startDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            },
            "description": "Filter by start date"
          },
          {
            "name": "endDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            },
            "description": "Filter by end date"
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 10
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated quotation list",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "totalCount": {
                      "type": "number",
                      "example": 25
                    },
                    "currentPage": {
                      "type": "number",
                      "example": 1
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/Quotation"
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
    "/api/quotations/{id}": {
      "get": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Get single quotation by ID or quotationNo (e.g. QT-00001)",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "example": "QT-00001"
          }
        ],
        "responses": {
          "200": {
            "description": "Complete quotation details"
          },
          "404": {
            "description": "Quotation not found"
          }
        }
      },
      "put": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Update quotation (editable only while in DRAFT status)",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateQuotationRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Quotation updated successfully"
          },
          "400": {
            "description": "Cannot edit quotation that is not in DRAFT status"
          }
        }
      },
      "delete": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Delete or cancel quotation",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Quotation deleted or cancelled successfully"
          },
          "400": {
            "description": "ACCEPTED quotations cannot be deleted"
          }
        }
      }
    },
    "/api/quotations/{id}/revise": {
      "post": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Create a new revision (e.g. QT-00001 -> QT-00001-R1) while preserving parent history",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateQuotationRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "New revision created successfully in DRAFT status"
          }
        }
      }
    },
    "/api/quotations/{id}/approve": {
      "post": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Approve quotation (PENDING_APPROVAL -> APPROVED)",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Quotation approved"
          },
          "400": {
            "description": "Only PENDING_APPROVAL quotations can be approved"
          }
        }
      }
    },
    "/api/quotations/{id}/submit-approval": {
      "post": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Submit DRAFT quotation for approval (DRAFT -> PENDING_APPROVAL)",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Quotation submitted for approval"
          },
          "400": {
            "description": "Only DRAFT quotations can be submitted"
          }
        }
      }
    },
    "/api/quotations/{id}/reject": {
      "post": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Reject quotation with required reason",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RejectQuotationRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Quotation rejected"
          },
          "400": {
            "description": "Rejection reason is required"
          }
        }
      }
    },
    "/api/quotations/{id}/send": {
      "post": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Mark approved quotation as SENT to customer (APPROVED -> SENT)",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Quotation marked as SENT"
          },
          "400": {
            "description": "Only APPROVED quotations can be marked as SENT"
          }
        }
      }
    },
    "/api/quotations/{id}/accept": {
      "post": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Customer accepts quotation (SENT -> ACCEPTED, ready for Sales Order conversion)",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Quotation accepted by customer"
          },
          "400": {
            "description": "Only SENT quotations can be accepted"
          }
        }
      }
    },
    "/api/quotations/{id}/expire": {
      "post": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Mark quotation as EXPIRED",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Quotation marked as EXPIRED"
          }
        }
      }
    },
    "/api/quotations/{id}/pdf": {
      "get": {
        "tags": [
          "Quotation Management"
        ],
        "summary": "Generate and stream professional Niltone Quotation PDF",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "example": "QT-00001"
          }
        ],
        "responses": {
          "200": {
            "description": "Print-ready PDF stream",
            "content": {
              "application/pdf": {
                "schema": {
                  "type": "string",
                  "format": "binary"
                }
              }
            }
          }
        }
      }
    },
    "/api/sales-orders": {
      "post": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Create Sales Order from Approved Quotation",
        "description": "Converts an approved Quotation into a confirmed Customer Order (Customer Order Entry stage). Takes a point-in-time snapshot of technical baseline, QC parameters, rate, and commercial terms. Sets initial status to DRAFT.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateSalesOrderFromQuotationRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Sales Order drafted successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/SalesOrder"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Quotation not approved or invalid parameters"
          }
        }
      },
      "get": {
        "tags": [
          "Sales Management"
        ],
        "summary": "List Sales Orders with Filtering & Role-Based Scoping",
        "description": "Returns paginated list of Sales Orders. Enforces role-based dataScope (Sales Executive sees own orders; Sales Manager & Admin see all).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by status (e.g. RELEASED, CONFIRMED)"
          },
          {
            "name": "customer",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Customer ID filter"
          },
          {
            "name": "leadId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by originating CRM Lead ID"
          },
          {
            "name": "materialCategory",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "WITH_PRETREATMENT or WITHOUT_PRETREATMENT"
          },
          {
            "name": "priority",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "LOW, NORMAL, or HIGH"
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            },
            "description": "From date (YYYY-MM-DD)"
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            },
            "description": "To date (YYYY-MM-DD)"
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search term"
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of Sales Orders",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer",
                      "example": 10
                    },
                    "total": {
                      "type": "integer",
                      "example": 45
                    },
                    "page": {
                      "type": "integer",
                      "example": 1
                    },
                    "totalPages": {
                      "type": "integer",
                      "example": 3
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/SalesOrder"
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
    "/api/sales-orders/pending-for-receiving": {
      "get": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Pending for Material Receiving Feed (Module 10)",
        "description": "Lists orders in RELEASED / READY_FOR_RECEIVING status. This is the authorization list consumed by security & plant gate for logging inbound challans.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "List of released orders ready for challan intake",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer"
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/SalesOrder"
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
    "/api/sales-orders/summary": {
      "get": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Sales Target vs Achieved Summary & Metrics",
        "description": "Provides KPI metrics: total orders, order value, confirmed count, pending approval count, conversion rate.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "Sales Order metrics summary",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "type": "object"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/sales-orders/export": {
      "get": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Export Sales Orders to CSV",
        "description": "Exports filtered Sales Orders as a CSV attachment.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "CSV file download",
            "content": {
              "text/csv": {
                "schema": {
                  "type": "string",
                  "format": "binary"
                }
              }
            }
          }
        }
      }
    },
    "/api/sales-orders/{id}": {
      "get": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Get Sales Order Details by ID",
        "description": "Fetches single order details. Enforces role-based masking (production sees technical/QC parameters, financial rate masked if unprivileged).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Sales Order details",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/SalesOrder"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Sales Order not found"
          }
        }
      },
      "put": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Update Sales Order Details",
        "description": "Updates Sales Order details. For DRAFT or PENDING_APPROVAL orders, updates fields directly and recalculates totals. For CONFIRMED/RELEASED orders, core changes automatically record an amendment and trigger manager re-approval.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "description": "Sales Order _id or Order Number (e.g. SO-00001)",
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateSalesOrderRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Sales Order updated successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Sales Order #SO-00001 updated successfully."
                    },
                    "data": {
                      "$ref": "#/components/schemas/SalesOrder"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Invalid input or order in terminal status"
          },
          "403": {
            "description": "Access denied: Can only edit own orders"
          },
          "404": {
            "description": "Sales Order not found"
          }
        }
      },
      "delete": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Delete Sales Order (Soft Delete)",
        "description": "Soft-deletes the Sales Order. Blocked if material has already entered the plant (MATERIAL_RECEIVED, IN_PRODUCTION, DELIVERED, BILLED).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "description": "Sales Order _id or Order Number (e.g. SO-00001)",
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/DeleteSalesOrderRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Sales Order deleted successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Sales Order #SO-00001 deleted successfully."
                    },
                    "data": {
                      "type": "object",
                      "properties": {
                        "_id": {
                          "type": "string",
                          "example": "6699a8b1c2d3e4f5a6b7c8d9"
                        },
                        "orderNumber": {
                          "type": "string",
                          "example": "SO-00001"
                        },
                        "isDeleted": {
                          "type": "boolean",
                          "example": true
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Cannot delete: Material already received or in production"
          },
          "403": {
            "description": "Access denied: Can only delete own orders"
          },
          "404": {
            "description": "Sales Order not found"
          }
        }
      }
    },
    "/api/sales-orders/{id}/approve": {
      "patch": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Internal Manager Approval (Locks Fields & Auto-Releases)",
        "description": "Sales Manager approves order. DRAFT/PENDING_APPROVAL -> CONFIRMED (locks commercial and technical fields) -> auto transitions to RELEASED (visible to Material Receiving). Enforces segregation of duties (creator cannot approve).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/ApproveSalesOrderRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Order approved and released to Material Receiving",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/SalesOrder"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Order not in approvable status"
          },
          "403": {
            "description": "Forbidden: Insufficient permissions or segregation of duties violation"
          }
        }
      }
    },
    "/api/sales-orders/{id}/amend": {
      "patch": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Raise Formal Amendment (Post-Confirmation Changes)",
        "description": "Submits tracked changes for a confirmed order. Logs to amendments[] with reason. If core commercial or technical/QC fields are altered, order re-opens as PENDING_APPROVAL.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/AmendSalesOrderRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Amendment recorded and re-approval triggered if required",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/SalesOrder"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Invalid change fields or order in non-amendable status"
          }
        }
      }
    },
    "/api/sales-orders/{id}/reject": {
      "patch": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Reject or Cancel Sales Order (Pre-Material Receiving Only)",
        "description": "Cancels a Sales Order before physical intake. PRD Rule 3: Rejection is blocked once status is MATERIAL_RECEIVED or later.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RejectSalesOrderRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Sales Order cancelled successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/SalesOrder"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Cancellation blocked: Material already received or in production"
          }
        }
      }
    },
    "/api/sales-orders/{id}/history": {
      "get": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Get Chronological Order History (Status + Amendments)",
        "description": "Returns full timeline combining status transitions, approvers, remarks, and amendment change requests.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Unified order history timeline",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "orderNumber": {
                      "type": "string"
                    },
                    "currentStatus": {
                      "type": "string"
                    },
                    "timeline": {
                      "type": "array",
                      "items": {
                        "type": "object"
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
    "/api/sales-orders/{id}/payment-status": {
      "get": {
        "tags": [
          "Sales Management"
        ],
        "summary": "Check Advance Payment Status",
        "description": "Checks linked payment records against advanceRequired and advancePercent terms.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Payment and advance clearance status",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "orderNumber": {
                      "type": "string"
                    },
                    "totalOrderValue": {
                      "type": "number"
                    },
                    "advanceRequired": {
                      "type": "boolean"
                    },
                    "requiredAdvanceAmount": {
                      "type": "number"
                    },
                    "totalReceived": {
                      "type": "number"
                    },
                    "isAdvanceCleared": {
                      "type": "boolean"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/production-plans/fetch-items": {
      "get": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Fetch Items for Production Planning (Live Challan Query)",
        "description": "Directly queries Module 10 Inbound Challans matching targetColour with live availableQty (acceptedQty - reservedQty > 0). Zero duplication.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "targetColour",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Target Niltone Colour Code (e.g. NILTON4)"
          },
          {
            "name": "planningBy",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "CUSTOMER, ITEM, or COLOUR"
          },
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Customer ID filter"
          },
          {
            "name": "itemId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Item name substring filter"
          }
        ],
        "responses": {
          "200": {
            "description": "Live available Challan items ready for planning",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer",
                      "example": 5
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "challanId": {
                            "type": "string"
                          },
                          "challanNo": {
                            "type": "string"
                          },
                          "customerName": {
                            "type": "string"
                          },
                          "item": {
                            "type": "string"
                          },
                          "niltoneColourCode": {
                            "type": "string"
                          },
                          "materialCategory": {
                            "type": "string"
                          },
                          "pretreatmentReq": {
                            "type": "boolean"
                          },
                          "acceptedQty": {
                            "type": "number"
                          },
                          "reservedQty": {
                            "type": "number"
                          },
                          "availableQty": {
                            "type": "number"
                          }
                        }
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
    "/api/production-plans": {
      "post": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Create Production Plan with Rows (Atomic Reservation)",
        "description": "Creates plan header + per-row concurrency-safe atomic reservation + stored Technical & QC deviations vs Sales Order baseline.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateProductionPlanRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Plan created with rows (or partial success)",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "type": "object",
                      "properties": {
                        "plan": {
                          "$ref": "#/components/schemas/ProductionPlanHeader"
                        },
                        "createdRows": {
                          "type": "array",
                          "items": {
                            "$ref": "#/components/schemas/ProductionPlanRow"
                          }
                        },
                        "failedRows": {
                          "type": "array",
                          "items": {
                            "type": "object"
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Validation error or zero rows succeeded"
          }
        }
      },
      "get": {
        "tags": [
          "Production Planning"
        ],
        "summary": "List Production Plans (Headers Only)",
        "description": "Returns paginated list of Production Plan headers.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "targetColour",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of Production Plans",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer"
                    },
                    "total": {
                      "type": "integer"
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/ProductionPlanHeader"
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
    "/api/production-plans/{id}": {
      "get": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Get Production Plan Details by ID (Header + Populated Rows)",
        "description": "Returns the plan header together with all populated rows (live Challan and Customer data).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Plan header with populated rows",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "type": "object",
                      "properties": {
                        "plan": {
                          "$ref": "#/components/schemas/ProductionPlanHeader"
                        },
                        "rows": {
                          "type": "array",
                          "items": {
                            "$ref": "#/components/schemas/ProductionPlanRow"
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Production Plan not found"
          }
        }
      }
    },
    "/api/production-plans/{id}/rows": {
      "get": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Get Rows Only for a Production Plan",
        "description": "Returns paginated list of rows belonging to a plan.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 50
            }
          },
          {
            "name": "approvalStatus",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "routeStatus",
            "in": "query",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Plan rows",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer"
                    },
                    "total": {
                      "type": "integer"
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/ProductionPlanRow"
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
    "/api/production-plans/{planId}/rows/{rowId}": {
      "patch": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Update Row (Pending Status Only)",
        "description": "Updates plannedQty, priority, or remarks while PENDING. Re-checks atomic reservation if plannedQty is modified.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "planId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "rowId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateProductionPlanRowRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Row updated successfully"
          },
          "400": {
            "description": "Row locked or insufficient available quantity"
          }
        }
      }
    },
    "/api/production-plans/{planId}/rows/{rowId}/approve": {
      "patch": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Approve Plan Row (Locks Editable Fields)",
        "description": "Sets approvalStatus to APPROVED and locks fields. Future changes must use /request-change.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "planId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "rowId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Row approved successfully"
          }
        }
      }
    },
    "/api/production-plans/{planId}/rows/{rowId}/reject": {
      "patch": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Reject Plan Row (Releases Atomic Reservation)",
        "description": "Sets approvalStatus to REJECTED and atomically releases the reserved quantity on the Challan.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "planId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "rowId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Row rejected and reservation released"
          }
        }
      }
    },
    "/api/production-plans/{planId}/rows/{rowId}/route": {
      "patch": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Route Row (Enforces Live Challan Category)",
        "description": "Routes approved row to Basket Filling (WITH_PRETREATMENT) or Conveyor Loading (WITHOUT_PRETREATMENT) based on live Challan category. Permanently locks /request-change.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "planId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "rowId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RouteProductionPlanRowRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Row successfully routed"
          },
          "400": {
            "description": "Routing mismatch with Challan materialCategory or row not approved"
          }
        }
      }
    },
    "/api/production-plans/{planId}/rows/{rowId}/request-change": {
      "patch": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Request Change Post-Approval (Blocked if Routed)",
        "description": "Submits a formal tracked change request for an approved row. Blocked if already routed.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "planId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "rowId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RequestChangeProductionPlanRowRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Change request submitted successfully"
          },
          "400": {
            "description": "Blocked: row already routed"
          }
        }
      }
    },
    "/api/production-plans/{planId}/rows/{rowId}/deviations": {
      "get": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Get Row Technical & QC Deviations Explicitly",
        "description": "Dedicated endpoint returning stored technicalParamsDeviation and qcParamsDeviation compared against the linked Sales Order baseline (Change Log #3).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "planId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "rowId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Stored deviations diff",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "rowId": {
                      "type": "string"
                    },
                    "technicalParamsDeviation": {
                      "type": "object"
                    },
                    "qcParamsDeviation": {
                      "type": "object"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/production-plans/export": {
      "get": {
        "tags": [
          "Production Planning"
        ],
        "summary": "Export Production Plans to CSV",
        "description": "Downloads CSV of production planning sheet rows.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "CSV download",
            "content": {
              "text/csv": {
                "schema": {
                  "type": "string",
                  "format": "binary"
                }
              }
            }
          }
        }
      }
    },
    "/api/lots/claimable-rows": {
      "get": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "Get approved plan rows eligible to be claimed into a Lot",
        "description": "Returns approved ProductionPlanRows where lotId is null. Supports filtering by targetColour and customerId.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "targetColour",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by colour code"
          },
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Customer ObjectId"
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 50
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of claimable rows"
          },
          "401": {
            "description": "Unauthorized"
          }
        }
      }
    },
    "/api/lots": {
      "post": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "Create a new Lot with atomic per-row claim",
        "description": "Atomically claims each planRowId into the new Lot. Partial success supported (rejected rows return reasons).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateLotRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Lot created successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/LotDetail"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Validation error or all claims failed"
          }
        }
      },
      "get": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "List Lots with live status and stage resolution",
        "description": "Returns paginated list of Lots with live-computed status (PLANNED, RUNNING, COMPLETED, DELAYED, CANCELLED).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "PLANNED",
                "RUNNING",
                "COMPLETED",
                "DELAYED",
                "CANCELLED"
              ]
            }
          },
          {
            "name": "targetColour",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated list of lots"
          }
        }
      }
    },
    "/api/lots/dashboard-summary": {
      "get": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "Get dashboard summary aggregate counts by status",
        "description": "Returns counts of Running, Completed, Delayed, Planned, and Cancelled lots, plus on-time completion percentage.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "Dashboard status breakdown",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/DashboardSummaryResponse"
                }
              }
            }
          }
        }
      }
    },
    "/api/lots/export": {
      "get": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "Export Lot Report (JSON or CSV)",
        "description": "Exports Lot Report data supporting JSON or CSV downloads.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "format",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "json",
                "csv"
              ],
              "default": "json"
            }
          },
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "targetColour",
            "in": "query",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Export report data or CSV file stream"
          }
        }
      }
    },
    "/api/lots/{id}": {
      "get": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "Get full Lot details by ID",
        "description": "Returns full Lot details including live-computed aggregate status, furthest-behind currentStage, customer list, and member plan rows with individual stages.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Lot details",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/LotDetail"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Lot not found"
          }
        }
      },
      "delete": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "Delete a Lot and release member rows",
        "description": "Deletes a Lot document, releases all claimed member plan rows back to the claimable pool (resets lotId to null), and automatically cancels any uncompleted basket loads. Blocked only if Lot is COMPLETED.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Lot deleted successfully and member plan rows released"
          },
          "400": {
            "description": "Cannot delete completed lot"
          },
          "404": {
            "description": "Lot not found"
          }
        }
      }
    },
    "/api/lots/{id}/add-rows": {
      "patch": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "Atomically add more approved plan rows to an existing Lot",
        "description": "Claims additional approved rows into the Lot. Allowed before completion.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/AddRowsToLotRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Rows processed and claimed"
          },
          "400": {
            "description": "Validation error"
          },
          "404": {
            "description": "Lot not found"
          }
        }
      }
    },
    "/api/lots/{id}/release-row": {
      "patch": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "Release a plan row from a Lot before production begins",
        "description": "Only allowed if that row has not yet started production (no Basket Load exists for it). Resets lotId to null.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/ReleaseRowFromLotRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Row released successfully"
          },
          "400": {
            "description": "Row already in production or invalid"
          }
        }
      }
    },
    "/api/lots/{id}/cancel": {
      "patch": {
        "tags": [
          "Lot Planning & Creation"
        ],
        "summary": "Cancel a Lot and release all member rows",
        "description": "Production Supervisor action. Releases all member rows (resets lotId to null) and sets Lot status to CANCELLED.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CancelLotRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Lot cancelled and member rows released"
          },
          "400": {
            "description": "Cannot cancel completed lot"
          }
        }
      }
    },
    "/api/material-receiving": {
      "post": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Create Inbound Material Receiving Entry (DRAFT)",
        "description": "Creates new Material Receiving entry from customer delivery challan. Generates atomic MR-YYYY-NNNN sequence.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateMaterialReceivingRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Entry created in DRAFT status",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/MaterialReceiving"
                    }
                  }
                }
              }
            }
          }
        }
      },
      "get": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "List & Filter Material Receiving Entries",
        "description": "Returns paginated list of Material Receiving entries with status, customer, date, and category filters.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by status (e.g. ACCEPTED, PENDING_VERIFICATION)"
          },
          {
            "name": "customer",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Customer ID"
          },
          {
            "name": "materialCategory",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "WITH_PRETREATMENT / WITHOUT_PRETREATMENT"
          },
          {
            "name": "challanNo",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Challan Number filter"
          },
          {
            "name": "availableForPlanning",
            "in": "query",
            "schema": {
              "type": "boolean"
            },
            "description": "true / false"
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of Material Receiving entries",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer"
                    },
                    "total": {
                      "type": "integer"
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/MaterialReceiving"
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
    "/api/material-receiving/available-for-planning": {
      "get": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Available for Planning Feed (Consumed by Production Planning)",
        "description": "Returns verified material items where availableForPlanning === true and status is ACCEPTED or PARTIALLY_ACCEPTED.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "targetColour",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Target colour filter"
          },
          {
            "name": "customer",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Customer ID"
          }
        ],
        "responses": {
          "200": {
            "description": "Planning feed items",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer"
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "type": "object"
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
    "/api/material-receiving/export": {
      "get": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Export Material Receiving Report to CSV",
        "description": "Exports filtered receiving and verification records as CSV file.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "CSV download",
            "content": {
              "text/csv": {
                "schema": {
                  "type": "string",
                  "format": "binary"
                }
              }
            }
          }
        }
      }
    },
    "/api/material-receiving/{id}": {
      "get": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Get Material Receiving Entry by ID",
        "description": "Returns full entry details including line items, verification statuses, rejection records, and audit timestamps.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Entry detail",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/MaterialReceiving"
                    }
                  }
                }
              }
            }
          }
        }
      },
      "put": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Update Header (DRAFT / PENDING_VERIFICATION only)",
        "description": "Edits vehicle, receiver, or challan details prior to finalization.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateMaterialReceivingHeaderRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Header updated successfully"
          },
          "400": {
            "description": "Entry is already finalized"
          }
        }
      },
      "delete": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Delete Material Receiving Entry (Pre-finalization only)",
        "description": "Soft deletes an entry while in DRAFT, PENDING_VERIFICATION, VERIFIED, or CANCELLED status. Finalized entries cannot be deleted to protect production planning integrity.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Entry deleted successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Material Receiving entry #MR-2026-0001 has been deleted successfully."
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Cannot delete finalized entry"
          },
          "404": {
            "description": "Entry not found"
          }
        }
      }
    },
    "/api/material-receiving/{id}/items": {
      "post": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Add Line Items to Entry",
        "description": "Appends line items while in DRAFT or PENDING_VERIFICATION status.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/AddMaterialReceivingItemsRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Items added successfully"
          }
        }
      }
    },
    "/api/material-receiving/{id}/submit": {
      "post": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Submit Entry for Verification (DRAFT -> PENDING_VERIFICATION)",
        "description": "Transitions entry to PENDING_VERIFICATION stage ready for inspection and physical counting.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Submitted for verification"
          }
        }
      }
    },
    "/api/material-receiving/{id}/verify": {
      "put": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Verify Receiving Entry (Direct / Whole Challan Verification)",
        "description": "Verifies material intake either directly ({ receivedQty, acceptedQty, rejectedQty }) or via batch items. Enforces hard rule: acceptedQty + rejectedQty === receivedQty. Auto-transitions status to VERIFIED.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/VerifyEntryRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Entry verified successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/MaterialReceiving"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Quantity mismatch or entry already finalized"
          },
          "404": {
            "description": "Entry not found"
          }
        }
      }
    },
    "/api/material-receiving/{id}/items/{itemId}/verify": {
      "put": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Verify Line Item Quantities (Hard Validation: accepted + rejected == received)",
        "description": "Records receivedQty, acceptedQty, rejectedQty. Hard error if accepted + rejected !== received.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "itemId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/VerifyItemRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Item verified successfully"
          },
          "400": {
            "description": "Quantity mismatch validation error"
          }
        }
      }
    },
    "/api/material-receiving/{id}/items/{itemId}/reject": {
      "post": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Log Rejection Record for Defective Pieces",
        "description": "Logs rejection reason, defective quantity, and action taken (RETURN / REWORK / HOLD). Mandatory when rejectedQty > 0.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "itemId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/LogRejectionRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Rejection record logged successfully"
          }
        }
      }
    },
    "/api/material-receiving/{id}/classify": {
      "put": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Classify Material Category (WITH_PRETREATMENT / WITHOUT_PRETREATMENT)",
        "description": "Sets treatment routing category. Mandatory prior to finalization.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/ClassifyMaterialCategoryRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Material category classified"
          }
        }
      }
    },
    "/api/material-receiving/{id}/attachments": {
      "post": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Upload Challan Copy & Material Inspection Images",
        "description": "Attaches physical inspection photos and delivery challan documents.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "multipart/form-data": {
              "schema": {
                "type": "object",
                "properties": {
                  "file": {
                    "type": "string",
                    "format": "binary",
                    "description": "Select actual image or PDF document from your computer to upload to Cloudinary"
                  }
                }
              }
            },
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UploadAttachmentsRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Attachments uploaded successfully"
          }
        }
      }
    },
    "/api/material-receiving/{id}/finalize": {
      "post": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Finalize Material Receiving (Locks Verification & Enables Production Planning)",
        "description": "Computes header status (ACCEPTED / PARTIALLY_ACCEPTED / REJECTED), flips availableForPlanning, creates/syncs verified Challan records for Module 6, and updates Sales Order to MATERIAL_RECEIVED.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Material Receiving entry finalized successfully"
          },
          "400": {
            "description": "Validation error (missing classification, quantity mismatch, or unrecorded rejection)"
          }
        }
      }
    },
    "/api/material-receiving/{id}/cancel": {
      "post": {
        "tags": [
          "Material Receiving & Verification"
        ],
        "summary": "Cancel Entry (Pre-finalization only)",
        "description": "Cancels entry raised in error. Blocked once verified or finalized.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CancelMaterialReceivingRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Entry cancelled successfully"
          },
          "400": {
            "description": "Cancellation blocked: entry already finalized"
          }
        }
      }
    },
    "/api/basket-loads/pending-plan-rows": {
      "get": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "List pending plan rows ready for Basket Loading (Strict 4-condition filter)",
        "description": "Returns rows that meet all 4 conditions simultaneously: (1) approvalStatus = APPROVED, (2) routeStatus = ROUTED_TO_BASKET_FILLING, (3) materialCategory = WITH_PRETREATMENT, (4) plannedQty - allocatedPcs > 0.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            },
            "description": "Page number"
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 50
            },
            "description": "Items per page"
          }
        ],
        "responses": {
          "200": {
            "description": "List of eligible pending plan rows",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "total": {
                      "type": "number",
                      "example": 1
                    },
                    "page": {
                      "type": "number",
                      "example": 1
                    },
                    "limit": {
                      "type": "number",
                      "example": 50
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/PendingPlanRowItem"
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
    "/api/basket-loads/search-plan-rows": {
      "get": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Smart search for eligible plan rows by any token",
        "description": "Searches exclusively within eligible pending plan rows matching Job No., Challan No., line reference, item description, size in MM, colour code, or customer name/code.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "q",
            "in": "query",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Token to search (e.g. 3660, CMT, NILTON4, OSTENTA, JOB/27/08)",
            "example": "3660"
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            },
            "description": "Max results to return"
          }
        ],
        "responses": {
          "200": {
            "description": "Matching eligible plan rows with combined display string",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "number",
                      "example": 1
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/SmartSearchPlanRowItem"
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
    "/api/basket-loads": {
      "get": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Get all Basket / Trolley loads",
        "description": "Filter and paginate basket loads by status, planRowId, or date.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "IN_PROGRESS",
                "READY_FOR_PRETREATMENT",
                "CANCELLED"
              ]
            },
            "description": "Filter by basket status"
          },
          {
            "name": "planRowId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by ProductionPlanRow ID"
          },
          {
            "name": "basketNo",
            "in": "query",
            "schema": {
              "type": "integer"
            },
            "description": "Filter by Basket Number (e.g. 1, 2, 3)"
          },
          {
            "name": "date",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            },
            "description": "Filter by load date (YYYY-MM-DD)"
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 50
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of basket loads",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "total": {
                      "type": "number",
                      "example": 1
                    },
                    "page": {
                      "type": "number",
                      "example": 1
                    },
                    "limit": {
                      "type": "number",
                      "example": 50
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/BasketTrolleyLoadResponse"
                      }
                    }
                  }
                }
              }
            }
          }
        }
      },
      "post": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Create a new Basket / Trolley load (Zero manual Challan/Item entry)",
        "description": "Accepts ONLY planRowId + basket parameters. Ignores any client-supplied challanId/challanItemId/item/customer/pcs/difference. Performs atomic allocation check on ProductionPlanRow.plannedQty via allocatedPcs without touching Module 10.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateBasketLoadRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Basket load created successfully with complete 3-layer linkage and live display",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Basket / Trolley load created successfully"
                    },
                    "data": {
                      "$ref": "#/components/schemas/BasketTrolleyLoadResponse"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Insufficient unallocated quantity, active duplicate basket number, or unrouted row"
          }
        }
      }
    },
    "/api/basket-loads/{id}": {
      "get": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Get Basket / Trolley load details by ID",
        "description": "Returns full Section 10 response shape including live challanMM, dynamic challanItemDisplay, and pcs mirror.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Basket load ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Basket load details",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/BasketTrolleyLoadResponse"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Basket load not found"
          }
        }
      },
      "delete": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Delete Basket / Trolley load by ID",
        "description": "Deletes the basket load document and releases reserved pieces back to the parent production plan row.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Basket load ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Basket load deleted successfully"
          },
          "404": {
            "description": "Basket load not found"
          }
        }
      }
    },

    "/api/basket-loads/{id}/progress": {
      "patch": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Update physical loading progress (toProcessedPcs & MM Measurement)",
        "description": "Updates actual physically loaded pieces. pcs in response automatically mirrors toProcessedPcs. Difference is server-computed against live challanMM if mmMeasurement is supplied.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Basket load ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateProgressRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Progress updated successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Basket progress updated successfully"
                    },
                    "data": {
                      "$ref": "#/components/schemas/BasketTrolleyLoadResponse"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/basket-loads/{id}/complete": {
      "patch": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Complete basket loading (Marks READY_FOR_PRETREATMENT)",
        "description": "Transitions status to READY_FOR_PRETREATMENT. Automatically releases any unused reservation (toPlannedPcs - toProcessedPcs) back to ProductionPlanRow.allocatedPcs.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Basket load ObjectId"
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CompleteBasketRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Basket load completed and unused reservation released",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Basket load marked as READY_FOR_PRETREATMENT"
                    },
                    "data": {
                      "$ref": "#/components/schemas/BasketTrolleyLoadResponse"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/basket-loads/{id}/cancel": {
      "patch": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Cancel basket load & release full reservation",
        "description": "Transitions status to CANCELLED. Automatically releases full toPlannedPcs reservation back to ProductionPlanRow.allocatedPcs.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Basket load ObjectId"
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CancelBasketRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Basket load cancelled and full reservation released",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Basket load cancelled and reservations released"
                    },
                    "data": {
                      "$ref": "#/components/schemas/BasketTrolleyLoadResponse"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/basket-loads/{id}/history": {
      "get": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Get audit history trail for a basket load",
        "description": "Returns chronological log of creation, progress updates, completion, or cancellation.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Basket load ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Audit history trail",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "number",
                      "example": 2
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/BasketHistoryItem"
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
    "/api/basket-loads/export": {
      "get": {
        "tags": [
          "Basket / Trolley Management"
        ],
        "summary": "Export Basket / Trolley loads (CSV or JSON)",
        "description": "Exports filtered basket loads for physical reporting and compliance.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "format",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "json",
                "csv"
              ],
              "default": "json"
            },
            "description": "Export format"
          },
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "date",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Exported data stream or JSON payload"
          }
        }
      }
    },
    "/api/pretreatment/pending-baskets": {
      "get": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "List baskets ready for pretreatment loading",
        "description": "Retrieves baskets with status READY_FOR_PRETREATMENT that do not currently have an active IN_PROGRESS pretreatment process. Populates live basket metadata (Basket No, Pcs, Customer, Length in MM).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "basketNo",
            "in": "query",
            "schema": {
              "type": "integer"
            },
            "description": "Filter by specific Basket Number (e.g. 1, 2, 3)"
          },
          {
            "name": "customerCode",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Customer Code regex"
          }
        ],
        "responses": {
          "200": {
            "description": "Pending baskets list"
          }
        }
      }
    },
    "/api/pretreatment/search-baskets": {
      "get": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Smart search pending baskets",
        "description": "Search ready baskets by Basket No, Customer Name/Code, Item, or Challan display tokens.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "q",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search query token (e.g. \"1\", \"CUST-001\", \"Aluminium Pipe\")"
          }
        ],
        "responses": {
          "200": {
            "description": "Matching baskets"
          }
        }
      }
    },
    "/api/pretreatment/processes": {
      "post": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Initialize Pretreatment Process (9-tank sequence)",
        "description": "Creates a new PretreatmentProcess for a basket. Server reads basket mmMeasurement, computes entryTank (>20ft -> Tank 2, else Tank 1), freezes length snapshot, and initializes tank sequence steps.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreatePretreatmentProcessRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Process initialized with generated tank steps"
          },
          "400": {
            "description": "Validation error or invalid basket status"
          },
          "409": {
            "description": "Active pretreatment process already in progress for this basket"
          }
        }
      }
    },
    "/api/pretreatment/pending-baskets/{id}": {
      "delete": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Delete pending basket from pretreatment queue",
        "description": "Deletes the pending basket load and restores reserved pieces to production plan row.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "BasketTrolleyLoad ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Pending basket deleted successfully"
          },
          "404": {
            "description": "Basket not found"
          }
        }
      }
    },
    "/api/pretreatment/processes/{id}": {
      "get": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Get full Pretreatment Process details",
        "description": "Retrieves process lifecycle, live linked basket metadata, tank steps progress, and QC outcome if available.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "PretreatmentProcess ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Process details"
          },
          "404": {
            "description": "Process not found"
          }
        }
      },
      "delete": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Delete Pretreatment Process & Reset Basket",
        "description": "Deletes the PretreatmentProcess, clean up its tank steps and QC records, and resets the underlying BasketTrolleyLoad status back to READY_FOR_PRETREATMENT.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "PretreatmentProcess ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Pretreatment process deleted and basket status reset to READY_FOR_PRETREATMENT"
          },
          "404": {
            "description": "Process not found"
          }
        }
      }
    },
    "/api/pretreatment/processes/{id}/tanks/{tankNumber}/start": {
      "patch": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Start specific tank immersion in strict sequence",
        "description": "Enforces strict sequential execution: Tank N can only start if all prior tanks in the sequence are COMPLETED.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "PretreatmentProcess ObjectId"
          },
          {
            "name": "tankNumber",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Tank Number (1-9)"
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/StartTankStepRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Tank immersion started"
          },
          "400": {
            "description": "Sequence violation or tank already completed"
          }
        }
      }
    },
    "/api/pretreatment/processes/{id}/tanks/{tankNumber}/complete": {
      "patch": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Complete tank immersion and record chemical parameters",
        "description": "Records completion timestamp, chemical bath parameters, and remarks. If this completes the final tank in sequence (Tank 9), the process automatically transitions to READY_FOR_QC.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "PretreatmentProcess ObjectId"
          },
          {
            "name": "tankNumber",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Tank Number (1-9)"
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CompleteTankStepRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Tank step completed"
          },
          "400": {
            "description": "Invalid status or tank already completed"
          }
        }
      }
    },
    "/api/pretreatment/processes/{id}/tanks": {
      "get": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Tank-wise process tracking view",
        "description": "Returns all 9 tanks for this process with execution timings and parameters.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "PretreatmentProcess ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Tank-wise tracking view"
          }
        }
      }
    },
    "/api/pretreatment/processes/{id}/qc": {
      "post": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Submit Pretreatment QC Result (Gatekeeper to Heating)",
        "description": "Submit QC decision for completed pretreatment process. Validates that acceptedQty + rejectedQty + reworkQty + pendingQty equals basket toProcessedPcs. Mandatory proof images required if rejectedQty > 0. If ACCEPTED, triggers Heating queue notification.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "PretreatmentProcess ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/SubmitQCRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "QC result recorded"
          },
          "400": {
            "description": "Sum violation, missing images on rejection, or invalid state"
          }
        }
      }
    },
    "/api/pretreatment/qc/{qcId}/reroute": {
      "patch": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Reroute rejected or rework material",
        "description": "Records destination (RAW_MATERIAL or PRETREATMENT_RESTART) for rejected/rework quantities.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "qcId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "PretreatmentQCResult ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RerouteQCRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Material rerouted"
          }
        }
      }
    },
    "/api/pretreatment/qc/{qcId}/history": {
      "get": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Get QC audit and approval history",
        "description": "Returns approval timeline and audit trail for a QC inspection.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "qcId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "PretreatmentQCResult ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "QC history and audit trail"
          }
        }
      }
    },
    "/api/pretreatment/export": {
      "get": {
        "tags": [
          "Pretreatment Management & QC"
        ],
        "summary": "Export Pretreatment Report (CSV or JSON)",
        "description": "Exports pretreatment operational report filtered by date range and process status.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "IN_PROGRESS",
                "READY_FOR_QC",
                "QC_ACCEPTED",
                "QC_REJECTED",
                "QC_HOLD",
                "REWORK"
              ]
            },
            "description": "Filter by process status"
          },
          {
            "name": "startDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            },
            "description": "Filter start date (YYYY-MM-DD)"
          },
          {
            "name": "endDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            },
            "description": "Filter end date (YYYY-MM-DD)"
          },
          {
            "name": "format",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "json",
                "csv"
              ],
              "default": "json"
            },
            "description": "Export format (\"csv\" downloads CSV file)"
          }
        ],
        "responses": {
          "200": {
            "description": "Export data or CSV file stream"
          }
        }
      }
    },
    "/api/heating/pending-baskets": {
      "get": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "List baskets cleared by Pretreatment QC ready for oven heating",
        "description": "Retrieves baskets with an ACCEPTED Pretreatment QC result, heatingRequired = true, and no active heating process. Includes expected temperature and hold time snapshots.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "basketNo",
            "in": "query",
            "schema": {
              "type": "integer"
            },
            "description": "Filter by specific Basket Number"
          },
          {
            "name": "customerCode",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Customer Code regex"
          }
        ],
        "responses": {
          "200": {
            "description": "Pending baskets ready for oven heating"
          }
        }
      }
    },
    "/api/heating/search-baskets": {
      "get": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "Smart search pending baskets for heating",
        "description": "Search ready baskets by Basket No, Customer Name/Code, Item, or Challan display tokens.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "q",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search query token (e.g. \"1\", \"TARUN\", \"CUST-001\")"
          }
        ],
        "responses": {
          "200": {
            "description": "Matching baskets"
          }
        }
      }
    },
    "/api/heating/processes": {
      "post": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "Initialize Heating Process in Oven",
        "description": "Creates a HeatingProcess for a basket cleared out of Pretreatment QC. Server snapshots expected temperature and hold time from technical baseline.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateHeatingProcessRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Heating process initialized"
          },
          "400": {
            "description": "Validation error or Pretreatment QC not accepted"
          },
          "409": {
            "description": "Active heating process already exists for this basket"
          }
        }
      }
    },
    "/api/heating/processes/{id}": {
      "get": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "Get full Heating Process details",
        "description": "Retrieves process timings, expected vs actual temperature/hold time deviations, and live basket data.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "HeatingProcess ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Process details"
          },
          "404": {
            "description": "Process not found"
          }
        }
      }
    },
    "/api/heating/processes/{id}/start": {
      "patch": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "Start oven heating run",
        "description": "Records oven start timestamp and changes status to IN_PROGRESS.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "HeatingProcess ObjectId"
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/StartHeatingRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Heating run started"
          }
        }
      }
    },
    "/api/heating/processes/{id}/complete": {
      "patch": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "Complete oven heating run and compute deviations",
        "description": "Records actual measured Oven Temperature (Oven Temp per PDF) and completion timestamp. Server computes actual hold time (in minutes) and temperature/hold time deviations against baseline.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "HeatingProcess ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CompleteHeatingRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Heating run completed and deviations stored"
          }
        }
      }
    },
    "/api/heating/processes/{id}/qc": {
      "post": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "Submit Heating QC Result (Gatekeeper to Segregation)",
        "description": "Submits Heating QC decision. Validates quantity sum equals basket processed pieces. Server verifies temperature and hold time against tolerance thresholds. If ACCEPTED, triggers Customer-wise Segregation queue notification.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "HeatingProcess ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/SubmitHeatingQCRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Heating QC result recorded"
          },
          "400": {
            "description": "Sum violation or invalid state"
          }
        }
      }
    },
    "/api/heating/qc/{qcId}/reroute": {
      "patch": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "Reroute rejected or rework material from heating",
        "description": "Records destination (RAW_MATERIAL, PRETREATMENT_RESTART, or HEATING_RESTART) for rejected/rework quantities.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "qcId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "HeatingQCResult ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RerouteHeatingQCRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Material rerouted"
          }
        }
      }
    },
    "/api/heating/qc/{qcId}/history": {
      "get": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "Get Heating QC audit and approval history",
        "description": "Returns approval timeline and audit trail for heating inspection.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "qcId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "HeatingQCResult ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "QC history and audit trail"
          }
        }
      }
    },
    "/api/heating/export": {
      "get": {
        "tags": [
          "Heating Management & QC"
        ],
        "summary": "Export Heating Report (CSV or JSON)",
        "description": "Exports heating operational report formatted matching spreadsheet columns (Date, Basket No, Pcs, Oven Temp, Start Time, Operator Name, Completed Time, Remark, QC Status, Next Step).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "PENDING",
                "IN_PROGRESS",
                "READY_FOR_QC",
                "QC_ACCEPTED",
                "QC_REJECTED",
                "QC_HOLD"
              ]
            },
            "description": "Filter by process status"
          },
          {
            "name": "startDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            },
            "description": "Filter start date (YYYY-MM-DD)"
          },
          {
            "name": "endDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            },
            "description": "Filter end date (YYYY-MM-DD)"
          },
          {
            "name": "format",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "json",
                "csv"
              ],
              "default": "json"
            },
            "description": "Export format (\"csv\" downloads CSV file)"
          }
        ],
        "responses": {
          "200": {
            "description": "Export data or CSV file stream"
          }
        }
      }
    },
    "/api/coating-runs/pending-batches": {
      "get": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "List Pending Segregation Batches for Coating",
        "description": "Returns SegregationBatches originating from Pretreatment/Heating QC that have available quantity remaining for spray coating.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search by Batch Number, Customer Name, Code, Item, or Colour"
          }
        ],
        "responses": {
          "200": {
            "description": "List of pending segregation batches"
          },
          "401": {
            "description": "Unauthorized"
          }
        }
      }
    },
    "/api/coating-runs/search-batches": {
      "get": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Search Batches (Autocomplete)",
        "description": "Quick lookup for batch numbers or customer names.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "q",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Query term"
          }
        ],
        "responses": {
          "200": {
            "description": "Matching batches"
          }
        }
      }
    },
    "/api/coating-runs": {
      "post": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Create New Coating Run",
        "description": "Initialises a spray-coating run, snapshots baseline technical specifications, and atomically locks allocated pieces from the SegregationBatch.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateCoatingRunRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Coating run created successfully"
          },
          "400": {
            "description": "Bad Request (Insufficient quantity or invalid input)"
          }
        }
      },
      "get": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "List Coating Runs (Filter & Pagination)",
        "description": "Retrieve coating runs filtered by unit, machine type, status, or date range.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "unit",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "UNIT_1",
                "UNIT_2",
                "UNIT_3"
              ]
            }
          },
          {
            "name": "machineType",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "AUTOMATIC",
                "MANUAL"
              ]
            }
          },
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "IN_PROGRESS",
                "COMPLETED",
                "CANCELLED"
              ]
            }
          },
          {
            "name": "nextStep",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "OVEN",
                "PACKING",
                "REWORK"
              ]
            }
          },
          {
            "name": "parameterDeviationFlag",
            "in": "query",
            "schema": {
              "type": "boolean"
            }
          },
          {
            "name": "challanNo",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Challan Number"
          },
          {
            "name": "item",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Item description"
          },
          {
            "name": "challanItemDisplay",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Challan & Item display string"
          },
          {
            "name": "customerCode",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Customer Code"
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Universal search across run number, challan, item, customer, colour"
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated coating runs"
          }
        }
      }
    },
    "/api/coating-runs/export": {
      "get": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Export Coating Runs (CSV)",
        "description": "Downloads CSV report of coating runs matching filters.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "CSV file download"
          }
        }
      }
    },
    "/api/coating-runs/{id}": {
      "get": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Get Coating Run Details & Audit History",
        "description": "Fetches full run details, technical parameters, QC checklist, 4-bucket quantities, and timeline history.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "CoatingRun ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Run details with audit trail"
          },
          "404": {
            "description": "Coating run not found"
          }
        }
      },
      "delete": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Delete Coating Run",
        "description": "Deletes a coating run, restores allocated quantity back to the segregation batch, and cleans up audit logs.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "CoatingRun ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Coating run deleted successfully and batch quantity restored"
          },
          "404": {
            "description": "Coating run not found"
          }
        }
      }
    },
    "/api/coating-runs/{id}/parameters": {
      "put": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Update Technical Parameters (Deviation Detection)",
        "description": "Updates actual booth technical parameters (air speed, gun speed, powder speed, conveyor speed, temperature, hold time, guns). Automatically computes deviation against baseline. If deviating, sets parameterDeviationFlag = true and triggers a pending approval request.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "CoatingRun ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateTechnicalParamsRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Parameters updated with deviation analysis"
          },
          "400": {
            "description": "Invalid run state"
          }
        }
      }
    },
    "/api/coating-runs/{id}/approve-parameters": {
      "post": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Approve Parameter Deviations (Manager / Supervisor)",
        "description": "Approves pending technical parameter deviations, setting approvedByName and unblocking the run for final completion.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "CoatingRun ObjectId"
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/ApproveParametersRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Parameter deviations approved"
          },
          "404": {
            "description": "Run not found"
          }
        }
      }
    },
    "/api/coating-runs/{id}/confirm-colour": {
      "put": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Confirm Powder Colour / Shade",
        "description": "Records confirmed powder shade and technician sign-off.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "CoatingRun ObjectId"
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/ConfirmColourRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Colour confirmed"
          }
        }
      }
    },
    "/api/coating-runs/{id}/qc-checklist": {
      "put": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Record In-Line Booth QC Checklist",
        "description": "Records in-line quality metrics: shadeAsPerMasterPlan, colourEven, thickness, MEK cure rub test, gloss, and micron. Derives PASS/FAIL status.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "CoatingRun ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/QCChecklistRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "In-line QC checklist recorded"
          }
        }
      }
    },
    "/api/coating-runs/{id}/quantities": {
      "put": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Record 4-Bucket Quantities",
        "description": "Reconciles piece count: approvedQty + rejectedQty must equal totalPcsLoaded. mgmtCustomerApprovedQty must be <= rejectedQty. finalApproveQty is server-calculated (approvedQty + mgmtCustomerApprovedQty).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "CoatingRun ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RecordQuantitiesRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "4-bucket quantities recorded"
          },
          "400": {
            "description": "Validation failed (Quantities do not balance)"
          }
        }
      }
    },
    "/api/coating-runs/{id}/complete": {
      "post": {
        "tags": [
          "Coating & Conveyor Management"
        ],
        "summary": "Complete Coating Run (Gatekeeper to Oven / Packing)",
        "description": "Finalises the coating run. Enforces that parameter deviations must be approved. Hands off to Oven (Module 14) or Packing (Module 23/24) via exclusive event notification.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "CoatingRun ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CompleteCoatingRunRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Coating run completed and downstream service notified"
          },
          "400": {
            "description": "Unapproved parameter deviations or quantity mismatch"
          }
        }
      }
    },
    "/api/oven-runs/pending-coating-runs": {
      "get": {
        "tags": [
          "Oven Management"
        ],
        "summary": "List Completed Coating Runs Pending Oven Curing",
        "description": "Returns completed coating runs with nextStep = OVEN that have remaining unallocated finalApproveQty.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search by Run Number, Challan, Item, Colour, or Customer"
          }
        ],
        "responses": {
          "200": {
            "description": "List of pending coating runs ready for Oven"
          },
          "401": {
            "description": "Unauthorized"
          }
        }
      }
    },
    "/api/oven-runs/search-coating-runs": {
      "get": {
        "tags": [
          "Oven Management"
        ],
        "summary": "Search Coating Runs (Autocomplete)",
        "description": "Quick lookup for completed coating runs ready for oven.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "q",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Query token"
          }
        ],
        "responses": {
          "200": {
            "description": "Matching coating runs"
          }
        }
      }
    },
    "/api/oven-runs": {
      "post": {
        "tags": [
          "Oven Management"
        ],
        "summary": "Create Oven Run (Atomic Reservation & Baseline Snapshot)",
        "description": "Initialises an OvenRun, freezes expected temperature and curing duration from baseline, and atomically reserves pcs from the linked CoatingRun.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateOvenRunRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Oven run created and curing started"
          },
          "400": {
            "description": "Bad Request (Insufficient quantity or invalid state)"
          }
        }
      },
      "get": {
        "tags": [
          "Oven Management"
        ],
        "summary": "List Oven Runs (Filter & Pagination)",
        "description": "Retrieve oven runs filtered by status, qcStatus, deviationFlag, or date range.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "IN_PROGRESS",
                "COMPLETED",
                "CANCELLED"
              ]
            }
          },
          {
            "name": "qcStatus",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "PENDING",
                "OK",
                "ISSUE"
              ]
            }
          },
          {
            "name": "deviationFlag",
            "in": "query",
            "schema": {
              "type": "boolean"
            }
          },
          {
            "name": "startDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "endDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated oven runs with live material/basket chain"
          }
        }
      }
    },
    "/api/oven-runs/export": {
      "get": {
        "tags": [
          "Oven Management"
        ],
        "summary": "Export Oven Runs (CSV)",
        "description": "Downloads CSV report of oven runs with all PDF-specified tracking fields.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "CSV file download"
          }
        }
      }
    },
    "/api/oven-runs/config": {
      "get": {
        "tags": [
          "Oven Management"
        ],
        "summary": "Get Oven Management System Configuration",
        "description": "Returns deviation tolerances and approval gating flag.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "Current configuration"
          }
        }
      },
      "put": {
        "tags": [
          "Oven Management"
        ],
        "summary": "Update Oven Management System Configuration",
        "description": "Configure approval gating requirement and tolerances.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateOvenConfigRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Updated configuration"
          }
        }
      }
    },
    "/api/oven-runs/{id}": {
      "get": {
        "tags": [
          "Oven Management"
        ],
        "summary": "Get Oven Run Details & Audit History",
        "description": "Fetches full oven run details, live material/customer chain, and timeline history.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "OvenRun ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Oven run details with live chain and audit history"
          },
          "404": {
            "description": "Oven run not found"
          }
        }
      }
    },
    "/api/oven-runs/{id}/history": {
      "get": {
        "tags": [
          "Oven Management"
        ],
        "summary": "Get Oven Run History Logs",
        "description": "Returns audit trail entries for an oven run.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "OvenRun ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Timeline history logs"
          }
        }
      }
    },
    "/api/oven-runs/{id}/complete": {
      "patch": {
        "tags": [
          "Oven Management"
        ],
        "summary": "Complete Oven Run (Deviation Analysis & QC Notification)",
        "description": "Records actual temperature and end time, server computes duration and deviations, checks optional approval rule, marks COMPLETED, and notifies Module 15 (Production QC).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "OvenRun ObjectId"
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CompleteOvenRunRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Oven run completed and Production QC notified"
          },
          "400": {
            "description": "Deviation requires approval or invalid run state"
          }
        }
      }
    },
    "/api/oven-runs/{id}/cancel": {
      "patch": {
        "tags": [
          "Oven Management"
        ],
        "summary": "Cancel Oven Run (Atomic Reservation Release)",
        "description": "Cancels an in-progress oven run and atomically releases allocated pieces back to the CoatingRun.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "OvenRun ObjectId"
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CancelOvenRunRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Oven run cancelled and reservation released"
          },
          "400": {
            "description": "Invalid run state"
          }
        }
      }
    },
    "/api/production-qc/pending": {
      "get": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "List Pending Runs for QC Inspection",
        "description": "Returns completed OvenRuns (COATING_OVEN stage) awaiting Production QC inspection.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "qcStage",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "COATING_OVEN",
                "FINAL"
              ],
              "default": "COATING_OVEN"
            }
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search by run number, challan, item, customer, or colour"
          }
        ],
        "responses": {
          "200": {
            "description": "Pending queue with live material/customer chain"
          }
        }
      }
    },
    "/api/production-qc/search": {
      "get": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Search Pending Queue (Autocomplete)",
        "description": "Quick lookup for pending runs in the QC queue.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "q",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Query token"
          },
          {
            "name": "qcStage",
            "in": "query",
            "schema": {
              "type": "string",
              "default": "COATING_OVEN"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Matching queue items"
          }
        }
      }
    },
    "/api/production-qc/parameters": {
      "get": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Get Active Master QC Parameters",
        "description": "Returns active dynamic checklist parameters (Shade, Colour Evenness, Thickness, MEK, Gloss, Micron).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "stage",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "COATING_OVEN",
                "FINAL"
              ],
              "default": "COATING_OVEN"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of active parameters from master"
          }
        }
      }
    },
    "/api/production-qc": {
      "post": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Initiate Production QC Evaluation",
        "description": "Records dynamic checklist evaluation against QCParameterMaster and links to the source OvenRun.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateQCResultRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "QC evaluation created successfully"
          },
          "400": {
            "description": "Bad Request (Duplicate QC or invalid source)"
          }
        }
      },
      "get": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "List QC Results (Filter & Pagination)",
        "description": "Retrieve QC results filtered by stage, final approval status, or date range.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "qcStage",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "COATING_OVEN",
                "FINAL"
              ]
            }
          },
          {
            "name": "finalQCApproval",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "PENDING",
                "APPROVED",
                "REJECTED"
              ]
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated list of QC results"
          }
        }
      }
    },
    "/api/production-qc/export": {
      "get": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Export QC Results (CSV)",
        "description": "Downloads CSV spreadsheet report with all 4-way quantities, approvals, and material details.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "CSV file download"
          }
        }
      }
    },
    "/api/production-qc/{id}": {
      "get": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Get QC Result Details & Derived Approval Status",
        "description": "Returns full QC details, material/customer chain, 4-way quantities, and auto-derived final approval.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "QC result details"
          },
          "404": {
            "description": "Not found"
          }
        }
      }
    },
    "/api/production-qc/{id}/history": {
      "get": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Get QC Approval & Modification History",
        "description": "Returns append-only audit trail of quantity changes and approvals.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "History log"
          }
        }
      }
    },
    "/api/production-qc/{id}/quantities": {
      "patch": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Record 4-Way Quantities (Reconciliation & Image Check)",
        "description": "Enforces hard constraint: acceptedQty + rejectedQty + reworkQty + holdQty == totalPcsUnderQC. Requires qcImages if rejectedQty > 0.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RecordQuantitiesRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Quantities reconciled and recorded"
          },
          "400": {
            "description": "Sum reconciliation failure or missing images"
          }
        }
      }
    },
    "/api/production-qc/{id}/internal-approval": {
      "patch": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Record Internal QA Approval (Gatekeeper)",
        "description": "Records internal approval. Triggers auto-derivation of finalQCApproval and notifies downstream if approved.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/InternalApprovalRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Internal approval recorded"
          }
        }
      }
    },
    "/api/production-qc/{id}/customer-approval": {
      "patch": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Record Customer Approval (Gated by required flag)",
        "description": "Records customer approval decision. Rejected with 400 if customer approval is not applicable for this record.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CustomerApprovalRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Customer approval recorded"
          },
          "400": {
            "description": "Customer approval not required"
          }
        }
      }
    },
    "/api/production-qc/{id}/reroute": {
      "patch": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Record Rework / Rejection Routing Decision",
        "description": "Specifies where failed or rework material goes (RAW_MATERIAL, COATING_RESTART, etc.).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RerouteRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Routing decision recorded"
          }
        }
      }
    },
    "/api/production-qc/{id}/hold-resolve": {
      "patch": {
        "tags": [
          "Production Quality Control (QC)"
        ],
        "summary": "Resolve & Reclassify Hold Quantities",
        "description": "Moves pieces out of holdQty into accepted, rejected, or rework while re-validating the sum constraint.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/HoldResolveRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Hold quantity reclassified"
          }
        }
      }
    },
    "/api/packing/types": {
      "get": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Get active packing types master list",
        "description": "Returns the 6 default PDF packing types (Single, Bunch, Bubble, Carton, Customised, Box Wrapping).",
        "responses": {
          "200": {
            "description": "Active packing types retrieved successfully"
          }
        }
      }
    },
    "/api/packing/batches/pending": {
      "get": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Get pending batches / QC ready queue",
        "description": "Lists approved Production QC results (COATING_OVEN stage) and open packing batches with remaining unallocated pieces (yetToPack > 0), populated with live material/customer chain.",
        "parameters": [
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search by Challan, Customer, Item, Colour, Batch Number"
          },
          {
            "name": "includeFullyAllocated",
            "in": "query",
            "schema": {
              "type": "boolean"
            },
            "description": "Include fully allocated batches"
          }
        ],
        "responses": {
          "200": {
            "description": "Pending queue retrieved successfully"
          }
        }
      }
    },
    "/api/packing/batches": {
      "post": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Create a Packing Batch from approved Production QC",
        "description": "Creates a single PackingBatch snapshotting totalAvailablePcs from ProductionQCResult.acceptedQty. Enforces unique constraint (1 batch per QC result).",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreatePackingBatchRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Packing batch created successfully"
          },
          "400": {
            "description": "QC not approved, already exists, or validation error"
          }
        }
      }
    },
    "/api/packing/batches/{id}": {
      "get": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Get packing batch details with derived fields and live chain",
        "description": "Returns full batch details with live customer/material chain, and derived totalBundles, yetToPack, and oddPcsAvailableToPack.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "PackingBatch ObjectId"
          }
        ],
        "responses": {
          "200": {
            "description": "Packing batch retrieved successfully"
          },
          "404": {
            "description": "Packing batch not found"
          }
        }
      }
    },
    "/api/packing/bundles": {
      "post": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Create a Packing Bundle with atomic reservation",
        "description": "Creates a physical bundle drawing piecesPerBundle from the batch. Performs an atomic conditional update to guarantee zero over-allocation.",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreatePackingBundleRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Packing bundle created successfully"
          },
          "400": {
            "description": "Over-allocation or invalid customisation details"
          }
        }
      },
      "get": {
        "tags": [
          "Packing Management"
        ],
        "summary": "List packing bundles with filters & pagination",
        "description": "Filters bundles by batch, status, inspectionStatus, readyForDispatch, dispatchStatus, date.",
        "parameters": [
          {
            "name": "packingBatchId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "IN_PROGRESS",
                "PACKED",
                "CANCELLED"
              ]
            }
          },
          {
            "name": "inspectionStatus",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "PENDING",
                "PASS",
                "FAIL"
              ]
            }
          },
          {
            "name": "readyForDispatch",
            "in": "query",
            "schema": {
              "type": "boolean"
            }
          },
          {
            "name": "dispatchStatus",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "NOT_DISPATCHED",
                "DISPATCHED"
              ]
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Bundles list retrieved successfully"
          }
        }
      }
    },
    "/api/packing/bundles/search": {
      "get": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Smart token search across packing bundles",
        "description": "Searches across Bundle Number, Batch Number, Customer, Challan, Item, Colour, and Operators.",
        "parameters": [
          {
            "name": "q",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search keyword"
          }
        ],
        "responses": {
          "200": {
            "description": "Search results returned successfully"
          }
        }
      }
    },
    "/api/packing/export": {
      "get": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Export packing bundles to CSV",
        "description": "Downloads CSV spreadsheet matching all PDF fields and columns.",
        "responses": {
          "200": {
            "description": "CSV file download",
            "content": {
              "text/csv": {}
            }
          }
        }
      }
    },
    "/api/packing/bundles/{id}": {
      "get": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Get packing bundle by ID with live chain",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Packing bundle retrieved successfully"
          },
          "404": {
            "description": "Bundle not found"
          }
        }
      }
    },
    "/api/packing/bundles/{id}/history": {
      "get": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Get append-only audit trail for packing bundle",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Audit history retrieved successfully"
          }
        }
      }
    },
    "/api/packing/bundles/{id}/progress": {
      "patch": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Update bundle fill progress (incremental packing)",
        "description": "Updates totalPcsPacked actual count (<= piecesPerBundle).",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateBundleProgressRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Bundle progress updated successfully"
          },
          "400": {
            "description": "Exceeded piecesPerBundle or invalid count"
          }
        }
      }
    },
    "/api/packing/bundles/{id}/complete": {
      "patch": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Mark bundle as PACKED and release unused reservation",
        "description": "Marks bundle PACKED. If totalPcsPacked < piecesPerBundle, automatically releases unused reservation difference back to PackingBatch.allocatedPcs.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Bundle completed and unused pcs released"
          }
        }
      }
    },
    "/api/packing/bundles/{id}/cancel": {
      "patch": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Cancel bundle and release full reservation",
        "description": "Marks bundle CANCELLED and atomically releases its entire allocated quantity back to PackingBatch.allocatedPcs.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CancelBundleRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Bundle cancelled and full reservation released"
          }
        }
      }
    },
    "/api/packing/bundles/{id}/inspect": {
      "patch": {
        "tags": [
          "Packing Management"
        ],
        "summary": "Inspect bundle (PASS / FAIL) and trigger Module 24",
        "description": "Inspector decision: sets inspectionStatus. Server derives readyForDispatch = (status === PASS). On PASS, notifies Module 24 Sticker/QR service.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/InspectBundleRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Inspection recorded and downstream notified if PASS"
          }
        }
      }
    },
    "/api/sticker-qr": {
      "post": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Generate a Sticker / QR Code for an Inspected Bundle (Idempotent)",
        "description": "Creates a single unique StickerQR record per bundle, freezes printSnapshot from live chain. If already generated, idempotently returns the existing record.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateStickerQRInput"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Sticker / QR already existed; returned existing record"
          },
          "201": {
            "description": "Sticker / QR record created successfully"
          },
          "400": {
            "description": "Validation error"
          }
        }
      },
      "get": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "List Sticker / QR records with filters and pagination",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "GENERATED",
                "PRINTED"
              ]
            }
          },
          {
            "name": "bundleId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "List of StickerQR records"
          }
        }
      }
    },
    "/api/sticker-qr/search": {
      "get": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Smart search for Stickers / QR Codes",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "q",
            "in": "query",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Search term"
          }
        ],
        "responses": {
          "200": {
            "description": "Matching sticker records"
          }
        }
      }
    },
    "/api/sticker-qr/export": {
      "get": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Export Sticker / QR records to CSV",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "CSV file download"
          }
        }
      }
    },
    "/api/sticker-qr/config": {
      "get": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Get system lookup configuration (access mode)",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "Current SystemConfig data"
          }
        }
      },
      "patch": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Update lookup access mode (Elevated Supervisor / Admin)",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/SystemConfigInput"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "System configuration updated successfully"
          },
          "403": {
            "description": "Forbidden: elevated role required"
          }
        }
      }
    },
    "/api/sticker-qr/lookup/{qrCodeValue}": {
      "get": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Resolve Full Live Traceability via QR Code Value",
        "description": "Resolves full live pipeline data: PackingBundle -> PackingBatch -> ProductionQC -> OvenRun -> CoatingRun -> SegregationBatch -> Basket/Pretreatment/Heating -> Challan -> Sales Order. In PUBLIC_READ_ONLY mode without auth, returns sanitized public summary.",
        "parameters": [
          {
            "name": "qrCodeValue",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "example": "NIL-Q7X9-A3F29C"
          }
        ],
        "responses": {
          "200": {
            "description": "Traceability data (Internal or Public)"
          },
          "401": {
            "description": "Authentication required in INTERNAL_ONLY mode"
          },
          "404": {
            "description": "QR Code not found or voided"
          }
        }
      }
    },
    "/api/sticker-qr/{id}": {
      "get": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Get Sticker / QR record by ID",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Sticker / QR details with printSnapshot"
          },
          "404": {
            "description": "Record not found"
          }
        }
      }
    },
    "/api/sticker-qr/{id}/render": {
      "get": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Render Printable Sticker Template with QR Code Data URL",
        "description": "Generates QR code on-the-fly (base64 Data URL and SVG vector) deterministically encoding /qr/{qrCodeValue}, along with structured print layout fields.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Render payload with QR image and printable layout"
          },
          "404": {
            "description": "Record not found"
          }
        }
      }
    },
    "/api/sticker-qr/{id}/mark-printed": {
      "patch": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Confirm Physical Sticker Print",
        "description": "Sets status to PRINTED and records operator timestamp.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "printedByName": {
                    "type": "string",
                    "example": "Vikram (Packing Op)"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Marked printed successfully"
          }
        }
      }
    },
    "/api/sticker-qr/{id}/reprint": {
      "patch": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Reprint Existing Sticker (Duplicate Copy)",
        "description": "Preserves identical qrCodeValue and printSnapshot. Increments reprintCount and logs reason into reprintHistory.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/ReprintInput"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Reprint recorded successfully"
          }
        }
      }
    },
    "/api/sticker-qr/{id}/regenerate": {
      "patch": {
        "tags": [
          "Sticker / QR Code Management"
        ],
        "summary": "Regenerate Print Snapshot for Data Correction (Supervisor Only)",
        "description": "Refreshes printSnapshot from live chain data while preserving the original qrCodeValue. Preserves previous snapshot in regenerateHistory for full auditability.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RegenerateInput"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Snapshot regenerated successfully"
          },
          "403": {
            "description": "Forbidden: elevated supervisor role required"
          }
        }
      }
    },
    "/api/dispatch/available-bundles": {
      "get": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Get Available Packed Bundles (Live Aggregate View)",
        "description": "Returns physical bundles with readyForDispatch=true, dispatchStatus=NOT_DISPATCHED, and unclaimed by any in-progress load. Resolves live Challan, Customer, Size, Colour per bundle with zero duplication. Also provides live Available Packed Pcs aggregates per Challan & Item with all 12 operational fields.",
        "parameters": [
          {
            "name": "challanId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Challan ID"
          },
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Customer ID"
          },
          {
            "name": "colourCode",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Colour Code"
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search bundle, customer, item"
          }
        ],
        "responses": {
          "200": {
            "description": "List of available bundles and live aggregates",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "totalAvailableBundles": {
                      "type": "number",
                      "example": 12
                    },
                    "totalAvailablePcs": {
                      "type": "number",
                      "example": 650
                    },
                    "totalMmReadyForDispatch": {
                      "type": "number",
                      "example": 1300000
                    },
                    "aggregates": {
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "challanId": {
                            "type": "string"
                          },
                          "challanNo": {
                            "type": "string"
                          },
                          "item": {
                            "type": "string"
                          },
                          "challanAndItem": {
                            "type": "string",
                            "example": "DC-2026-001 | Aluminum Section 25x25"
                          },
                          "customerCode": {
                            "type": "string",
                            "example": "CUST-009"
                          },
                          "customerName": {
                            "type": "string",
                            "example": "Apex Windows & Facades Pvt Ltd"
                          },
                          "size": {
                            "type": "number",
                            "example": 2000
                          },
                          "perPcsMm": {
                            "type": "number",
                            "example": 2000
                          },
                          "availablePackedPcs": {
                            "type": "number",
                            "example": 350
                          },
                          "totalMmReadyForDispatch": {
                            "type": "number",
                            "example": 700000
                          },
                          "totalPcsQcApproved": {
                            "type": "number",
                            "example": 350
                          },
                          "totalPcsQcRejected": {
                            "type": "number",
                            "example": 10
                          },
                          "grandTotalPcs": {
                            "type": "number",
                            "example": 360
                          },
                          "totalMmReadyForBilling": {
                            "type": "number",
                            "example": 700000
                          },
                          "sendToBilling": {
                            "type": "boolean",
                            "example": true
                          },
                          "billingStatus": {
                            "type": "string",
                            "example": "PENDING"
                          },
                          "bundleCount": {
                            "type": "number",
                            "example": 7
                          }
                        }
                      }
                    },
                    "bundles": {
                      "type": "array",
                      "items": {
                        "type": "object"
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
    "/api/dispatch/loads": {
      "post": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Create Dispatch Load Trip",
        "description": "Creates a new vehicle trip record with vehicle, driver, transporter details in PENDING state.",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateDispatchLoadRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Dispatch load created successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/DispatchLoad"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Vehicle number or required field missing"
          }
        }
      },
      "get": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "List Dispatch Loads with Filters & Pagination",
        "parameters": [
          {
            "name": "loadingStatus",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "PENDING",
                "IN_PROGRESS",
                "LOADED",
                "DISPATCHED",
                "CANCELLED"
              ]
            }
          },
          {
            "name": "date",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "startDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "endDate",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated list of dispatch loads",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "total": {
                      "type": "number",
                      "example": 5
                    },
                    "page": {
                      "type": "number",
                      "example": 1
                    },
                    "limit": {
                      "type": "number",
                      "example": 20
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/DispatchLoad"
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
    "/api/dispatch/loads/{id}": {
      "get": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Get Dispatch Load by ID (Full Detail with Items & Live Bundles)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Full dispatch load details",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/DispatchLoad"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Dispatch Load not found"
          }
        }
      }
    },
    "/api/dispatch/loads/{loadId}/items": {
      "post": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Add Item Line to Load with Atomic Per-Bundle Claiming",
        "description": "Atomically claims each selected PackingBundle. If any bundle is already claimed by another load or not ready, partial success is reported per bundle. Server computes dispatchQuantity as sum of claimed bundles totalPcsPacked.",
        "parameters": [
          {
            "name": "loadId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/AddItemToLoadRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Item added with claimed bundles report",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "type": "object",
                      "properties": {
                        "item": {
                          "$ref": "#/components/schemas/DispatchLoadItem"
                        },
                        "claimResults": {
                          "type": "array",
                          "items": {
                            "type": "object"
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Invalid load or missing required bundleIds"
          },
          "409": {
            "description": "All submitted bundles are already claimed or unavailable"
          }
        }
      }
    },
    "/api/dispatch/loads/{loadId}/items/{itemId}": {
      "patch": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Update Claimed Bundles on Item Line",
        "description": "Adds or removes bundles from an in-progress load line. Newly added bundles are atomically claimed; removed bundles are released.",
        "parameters": [
          {
            "name": "loadId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "itemId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UpdateItemBundlesRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Item updated successfully"
          },
          "400": {
            "description": "Cannot modify dispatched/cancelled load"
          },
          "404": {
            "description": "Item not found"
          }
        }
      },
      "delete": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Remove Item Line from Load",
        "description": "Releases all claimed bundles for this item back to the available pool and removes the item line.",
        "parameters": [
          {
            "name": "loadId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "itemId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Item removed and claimed bundles released"
          },
          "400": {
            "description": "Cannot remove item from dispatched load"
          },
          "404": {
            "description": "Item not found"
          }
        }
      }
    },
    "/api/dispatch/loads/{loadId}/complete-loading": {
      "patch": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Finalize Loading (Mark LOADED)",
        "description": "Records delivery challan number, total gross/net weight, photographic proof, and transitions loadingStatus to LOADED.",
        "parameters": [
          {
            "name": "loadId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CompleteLoadingRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Loading marked as LOADED"
          },
          "400": {
            "description": "Load is empty or already dispatched"
          }
        }
      }
    },
    "/api/dispatch/loads/{loadId}/dispatch": {
      "patch": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Physical Vehicle Dispatch (Mark DISPATCHED)",
        "description": "Vehicle departure action: transitions loadingStatus to DISPATCHED. For EVERY claimed bundle, fires packingService.markDispatched(). For EVERY item, sets readyForBilling=true and fires billingService.notifyReady(). Action is irreversible.",
        "parameters": [
          {
            "name": "loadId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Load dispatched, bundles marked dispatched, items sent to Billing queue"
          },
          "400": {
            "description": "Load already dispatched or empty"
          }
        }
      }
    },
    "/api/dispatch/loads/{loadId}/cancel": {
      "patch": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Cancel Dispatch Load",
        "description": "Releases all claimed bundles back to the available pool. Blocked if load is already DISPATCHED.",
        "parameters": [
          {
            "name": "loadId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CancelLoadRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Load cancelled and all bundles released"
          },
          "400": {
            "description": "Cannot cancel an already dispatched load"
          }
        }
      }
    },
    "/api/dispatch/loads/{loadId}/history": {
      "get": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Get Complete Dispatch History & Tracking Details",
        "parameters": [
          {
            "name": "loadId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Chronological audit trail of load lifecycle",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "loadNumber": {
                      "type": "string"
                    },
                    "loadingStatus": {
                      "type": "string"
                    },
                    "history": {
                      "type": "array",
                      "items": {
                        "type": "object"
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
    "/api/dispatch/export": {
      "get": {
        "tags": [
          "Dispatch / Material Loading"
        ],
        "summary": "Export Dispatch Records to CSV",
        "parameters": [
          {
            "name": "loadingStatus",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "date",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "CSV file download of dispatch records",
            "content": {
              "text/csv": {
                "schema": {
                  "type": "string"
                }
              }
            }
          }
        }
      }
    },
    "/api/billing/pending-dispatch-items": {
      "get": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Get Pending Dispatch Items Ready for Invoicing",
        "description": "Returns physical DispatchLoadItems that have been dispatched (readyForBilling=true) but not yet invoiced (billingStatus=PENDING). Provides live Challan, Customer, Quantity, MM, and Bundle details.",
        "parameters": [
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Customer ID"
          },
          {
            "name": "challanId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Challan ID"
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Search challan, customer, item"
          }
        ],
        "responses": {
          "200": {
            "description": "List of pending dispatch items",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "total": {
                      "type": "number",
                      "example": 4
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "type": "object"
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
    "/api/billing/invoices": {
      "post": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Create Draft Invoice from Dispatched Lines",
        "description": "Atomically claims one or more DispatchLoadItems. Resolves customer, item descriptions, and standard pricing. Calculates subtotal, GST, discount, and total. Returns invoice in DRAFT state.",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateDraftInvoiceRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Draft invoice created successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/BillingInvoice"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Bad request or customer mismatch across lines"
          },
          "409": {
            "description": "Conflict: One or more dispatch lines already claimed or invoiced"
          }
        }
      },
      "get": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "List Invoices with Filters & Pagination",
        "parameters": [
          {
            "name": "invoiceStatus",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "DRAFT",
                "ISSUED",
                "PARTIALLY_PAID",
                "PAID",
                "OVERDUE",
                "CANCELLED"
              ]
            }
          },
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated list of invoices",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "total": {
                      "type": "number",
                      "example": 10
                    },
                    "page": {
                      "type": "number",
                      "example": 1
                    },
                    "limit": {
                      "type": "number",
                      "example": 20
                    },
                    "totalPages": {
                      "type": "number",
                      "example": 1
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/BillingInvoice"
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
    "/api/billing/invoices/{id}": {
      "get": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Get Invoice by ID (with Snapshot & Payment Allocations)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Full invoice details",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/BillingInvoice"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Invoice not found"
          }
        }
      }
    },
    "/api/billing/invoices/{id}/issue": {
      "patch": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Issue Invoice (Freeze Snapshot, Debit Ledger, Mark Lines INVOICED)",
        "description": "Finalizes a DRAFT invoice. Freezes immutable invoiceSnapshot with customer GST and billing details. Atomically marks claimed dispatch lines INVOICED via Module 25. Appends sequential INVOICE_DEBIT entry to CustomerLedgerEntry.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Invoice issued successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/BillingInvoice"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Only DRAFT invoices can be issued"
          },
          "404": {
            "description": "Invoice not found"
          }
        }
      }
    },
    "/api/billing/invoices/{id}/cancel": {
      "patch": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Cancel Draft Invoice (Release Claimed Lines)",
        "description": "Allowed ONLY while invoice is in DRAFT state. Releases claimed dispatch lines back to PENDING billing pool so they can be re-invoiced. Sets invoice status to CANCELLED.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CancelInvoiceRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Draft invoice cancelled successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/BillingInvoice"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Only DRAFT invoices can be cancelled"
          },
          "404": {
            "description": "Invoice not found"
          }
        }
      }
    },
    "/api/billing/payments": {
      "post": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Record Customer Payment (Cash, Cheque, UPI, Bank Transfer)",
        "description": "Records received customer payment. Validates instrument mode details. Creates payment in RECEIVED status with unallocatedAmount equal to full payment amount. Satisfies advance payment checks for Module 5 Sales Orders.",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/RecordPaymentRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Payment recorded successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "$ref": "#/components/schemas/Payment"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Invalid amount or missing instrument details"
          }
        }
      },
      "get": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "List Recorded Payments with Filters & Pagination",
        "parameters": [
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "paymentMode",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "CASH",
                "CHEQUE",
                "UPI",
                "BANK_TRANSFER"
              ]
            }
          },
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "RECEIVED",
                "PARTIALLY_ALLOCATED",
                "FULLY_ALLOCATED"
              ]
            }
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "search",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated list of payments",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "total": {
                      "type": "number",
                      "example": 15
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/Payment"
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
    "/api/billing/payments/{id}/allocate": {
      "patch": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Allocate Payment to Invoices (Partial / Advance Settlement)",
        "description": "Atomically applies unallocated payment funds against one or more outstanding invoices. Recomputes outstandingBalance and transitions invoiceStatus (PARTIALLY_PAID or PAID). Writes sequential PAYMENT_CREDIT entries into Customer Ledger.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/AllocatePaymentRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Payment allocated successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string"
                    },
                    "data": {
                      "type": "object"
                    }
                  }
                }
              }
            }
          },
          "400": {
            "description": "Allocation exceeds payment unallocated amount or invoice balance"
          },
          "404": {
            "description": "Payment not found"
          }
        }
      }
    },
    "/api/billing/customer-ledger/{customerId}": {
      "get": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Get Customer Ledger (Immutable Chronological Audit Trail)",
        "description": "Returns the complete auto-generated, read-only customer ledger. Shows chronological DEBIT (Invoices) and CREDIT (Payment allocations) entries with mathematically consistent sequential runningBalance.",
        "parameters": [
          {
            "name": "customerId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Customer ledger entries and running balance",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "customerId": {
                      "type": "string"
                    },
                    "customerName": {
                      "type": "string"
                    },
                    "customerCode": {
                      "type": "string"
                    },
                    "totalEntries": {
                      "type": "number",
                      "example": 12
                    },
                    "totalDebits": {
                      "type": "number",
                      "example": 150000
                    },
                    "totalCredits": {
                      "type": "number",
                      "example": 100000
                    },
                    "currentOutstandingBalance": {
                      "type": "number",
                      "example": 50000
                    },
                    "entries": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/CustomerLedgerEntry"
                      }
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Customer not found"
          }
        }
      }
    },
    "/api/billing/outstanding-report": {
      "get": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Get Outstanding Report with Aging Analysis",
        "description": "Returns all unpaid, partially-paid, and overdue invoices grouped by customer with aging buckets (0-30 days, 31-60 days, 61-90 days, 90+ days).",
        "parameters": [
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            },
            "description": "Filter by Customer ID"
          },
          {
            "name": "overdueOnly",
            "in": "query",
            "schema": {
              "type": "boolean"
            },
            "description": "Filter only overdue invoices"
          }
        ],
        "responses": {
          "200": {
            "description": "Outstanding report breakdown",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "totalOutstanding": {
                      "type": "number",
                      "example": 250000
                    },
                    "totalUnpaidInvoices": {
                      "type": "number",
                      "example": 8
                    },
                    "overdueCount": {
                      "type": "number",
                      "example": 2
                    },
                    "customersCount": {
                      "type": "number",
                      "example": 4
                    },
                    "data": {
                      "type": "array",
                      "items": {
                        "type": "object"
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
    "/api/billing/financial-reports": {
      "get": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Get Financial Reports & KPI Summary",
        "description": "Provides executive accounting KPIs: total billed, total GST collected, total payments received, collection efficiency percentage, and payment instrument breakdown.",
        "parameters": [
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Financial KPI summary",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "totalBilled": {
                      "type": "number",
                      "example": 500000
                    },
                    "totalGstCollected": {
                      "type": "number",
                      "example": 90000
                    },
                    "totalPaymentsReceived": {
                      "type": "number",
                      "example": 420000
                    },
                    "totalAllocatedPayments": {
                      "type": "number",
                      "example": 380000
                    },
                    "totalUnallocatedAdvance": {
                      "type": "number",
                      "example": 40000
                    },
                    "totalOutstanding": {
                      "type": "number",
                      "example": 120000
                    },
                    "collectionEfficiency": {
                      "type": "string",
                      "example": "76%"
                    },
                    "paymentsByMode": {
                      "type": "object"
                    },
                    "invoicesSummary": {
                      "type": "object"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/billing/export": {
      "get": {
        "tags": [
          "Billing & Accounts"
        ],
        "summary": "Export Invoices, Payments, or Customer Ledger to CSV",
        "parameters": [
          {
            "name": "type",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "invoices",
                "payments",
                "ledger"
              ],
              "default": "invoices"
            }
          },
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "CSV file download",
            "content": {
              "text/csv": {
                "schema": {
                  "type": "string"
                }
              }
            }
          }
        }
      }
    },
    "/api/accounts/payments": {
      "post": {
        "tags": [
          "Accounts & Financial Ledger"
        ],
        "summary": "Record Customer Payment / Receipt Entry",
        "description": "Records multi-mode collection (Bank Transfer, UPI, Cheque, Cash) with optional TDS deduction and auto-settlement to unpaid invoices.",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": ["customerId", "amount", "paymentMode"],
                "properties": {
                  "customerId": { "type": "string" },
                  "amount": { "type": "number", "example": 50000 },
                  "paymentMode": { "type": "string", "enum": ["CASH", "CHEQUE", "BANK_TRANSFER", "UPI"] },
                  "paymentDate": { "type": "string", "format": "date" },
                  "referenceNumber": { "type": "string", "example": "UTR987654321" },
                  "tdsAmount": { "type": "number", "example": 0 },
                  "notes": { "type": "string" }
                }
              }
            }
          }
        },
        "responses": {
          "201": { "description": "Payment recorded successfully" }
        }
      },
      "get": {
        "tags": [
          "Accounts & Financial Ledger"
        ],
        "summary": "List All Payment Receipts",
        "description": "Lists all payment receipts with filtering by customer, mode, and date range.",
        "responses": {
          "200": { "description": "List of payments" }
        }
      }
    },
    "/api/accounts/customer-ledger/{customerId}": {
      "get": {
        "tags": [
          "Accounts & Financial Ledger"
        ],
        "summary": "Get Customer Statement of Account (Double-Entry Ledger)",
        "description": "Returns full chronological debit/credit transactions (Invoices + Payments) with running balance.",
        "parameters": [
          {
            "name": "customerId",
            "in": "path",
            "required": true,
            "schema": { "type": "string" }
          }
        ],
        "responses": {
          "200": { "description": "Customer ledger statement" }
        }
      }
    },
    "/api/accounts/outstanding-report": {
      "get": {
        "tags": [
          "Accounts & Financial Ledger"
        ],
        "summary": "Customer Outstanding Receivables & Aging Report",
        "description": "Returns customer-wise balances categorized by aging buckets (1-30d, 31-60d, 60+d).",
        "responses": {
          "200": { "description": "Outstanding aging report" }
        }
      }
    },
    "/api/accounts/financial-reports": {
      "get": {
        "tags": [
          "Accounts & Financial Ledger"
        ],
        "summary": "Accounts Financial Summary & Cashflow KPI",
        "description": "Aggregated summary of Total Billed, Total Collected Receipts, and Net Outstanding Dues.",
        "responses": {
          "200": { "description": "Financial summary report" }
        }
      }
    },
    "/api/accounts/export": {
      "get": {
        "tags": [
          "Accounts & Financial Ledger"
        ],
        "summary": "Export Accounts Ledger Data as CSV",
        "responses": {
          "200": { "description": "CSV export" }
        }
      }
    },
    "/api/payment-followup/schedules": {
      "post": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "Create Follow-Up Schedule for Invoice",
        "description": "Creates an automated reminder schedule for an ISSUED invoice with outstanding balance. Idempotent — returns existing schedule if already created.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/CreateFollowUpScheduleRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Schedule created successfully"
          },
          "400": {
            "description": "Bad request or invoice not issued"
          },
          "404": {
            "description": "Invoice not found"
          }
        }
      },
      "get": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "List Follow-Up Schedules",
        "description": "Returns paginated list of follow-up schedules with live-joined Module 28 invoice balances and customer details.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "status",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "ACTIVE",
                "CLOSED"
              ]
            }
          },
          {
            "name": "escalationLevel",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "NONE",
                "LEVEL_1",
                "LEVEL_2",
                "LEVEL_3"
              ]
            }
          },
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "overdueOnly",
            "in": "query",
            "schema": {
              "type": "boolean"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated follow-up schedules"
          }
        }
      }
    },
    "/api/payment-followup/schedules/{id}": {
      "get": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "Get Schedule Details by ID",
        "description": "Returns complete schedule with reminder stages, live invoice status, and linked CRM activity log history.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Schedule details"
          },
          "404": {
            "description": "Schedule not found"
          }
        }
      }
    },
    "/api/payment-followup/schedules/{id}/escalate": {
      "patch": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "Manual Escalation Override (Supervisor)",
        "description": "Manually sets escalation level. Sets manualEscalationOverride=true so automatic cron does not downgrade it.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/EscalateScheduleRequest"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Schedule escalated successfully"
          },
          "400": {
            "description": "Invalid escalation level"
          },
          "404": {
            "description": "Schedule not found"
          }
        }
      }
    },
    "/api/payment-followup/activities": {
      "post": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "Log Manual Follow-Up Activity",
        "description": "Logs human outreach action (Call, Meeting, WhatsApp, Email) with outcome and next action dates.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/LogFollowUpActivityRequest"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Activity logged successfully"
          },
          "400": {
            "description": "Missing required activity fields"
          },
          "404": {
            "description": "Invoice not found"
          }
        }
      },
      "get": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "List Follow-Up Activities",
        "description": "Filterable list of all logged manual outreach activities.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "invoiceId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "activityType",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "outcome",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Paginated activities"
          }
        }
      }
    },
    "/api/payment-followup/due-today": {
      "get": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "Get Reminders Due Today",
        "description": "Returns all pending reminder stages scheduled for today.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "List of reminder stages due today"
          }
        }
      }
    },
    "/api/payment-followup/report": {
      "get": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "Payment Follow-Up Report",
        "description": "Comprehensive report with ageing buckets (Current, 1-15, 16-30, 31-60, 60+), latest outreach outcomes, and escalation status.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "customerId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "escalationLevel",
            "in": "query",
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Payment follow-up report with bucket summaries"
          }
        }
      }
    },
    "/api/payment-followup/export": {
      "get": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "Export Follow-Up Report as CSV",
        "description": "Downloads CSV formatted follow-up report.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "CSV file download",
            "content": {
              "text/csv": {}
            }
          }
        }
      }
    },
    "/api/payment-followup/process-reminders": {
      "post": {
        "tags": [
          "Payment Follow-Up"
        ],
        "summary": "Trigger Due Reminders & Escalations Processing",
        "description": "Manual or cron execution trigger that fires due reminders, recomputes days overdue, updates escalation levels, and sends notifications.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "Processing summary"
          }
        }
      }
    },
    "/api/dashboard": {
      "get": {
        "tags": [
          "Dashboard & Analytics (Module 31)"
        ],
        "summary": "Get Role-Resolved Dashboard Widgets View",
        "description": "Retrieves live or cached aggregation widgets scoped strictly to the authenticated user's role and personal layout preferences.",
        "parameters": [
          {
            "name": "forceRefresh",
            "in": "query",
            "schema": {
              "type": "boolean",
              "default": false
            },
            "description": "Set to true to bypass cache and force fresh database aggregations"
          }
        ],
        "responses": {
          "200": {
            "description": "Dashboard assembled with live or cached widgets",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/DashboardResponse"
                }
              }
            }
          }
        }
      }
    },
    "/api/dashboard/widgets/{widgetKey}": {
      "get": {
        "tags": [
          "Dashboard & Analytics (Module 31)"
        ],
        "summary": "Get Single Dashboard Widget Data",
        "description": "Fetches single widget aggregation. Supports ?forceRefresh=true for on-demand widget refresh.",
        "parameters": [
          {
            "name": "widgetKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string",
              "example": "ORDER_SUMMARY"
            }
          },
          {
            "name": "forceRefresh",
            "in": "query",
            "schema": {
              "type": "boolean",
              "default": false
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Widget data with payload and drill-down filters"
          },
          "403": {
            "description": "Role does not have permission to view this widget"
          },
          "404": {
            "description": "Widget not found"
          }
        }
      }
    },
    "/api/dashboard/preferences": {
      "get": {
        "tags": [
          "Dashboard & Analytics (Module 31)"
        ],
        "summary": "Get Current User Dashboard Preferences",
        "responses": {
          "200": {
            "description": "User custom widget order and hidden widgets"
          }
        }
      },
      "patch": {
        "tags": [
          "Dashboard & Analytics (Module 31)"
        ],
        "summary": "Update User Dashboard Preferences",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "$ref": "#/components/schemas/UserDashboardPreference"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Preferences saved successfully"
          }
        }
      }
    },
    "/api/dashboard/export": {
      "get": {
        "tags": [
          "Dashboard & Analytics (Module 31)"
        ],
        "summary": "Export Dashboard Snapshot Summary",
        "description": "Exports flat summary of all widgets accessible to the authenticated user for reporting.",
        "responses": {
          "200": {
            "description": "Exported dashboard data"
          }
        }
      }
    },
    "/api/dashboard/admin/widgets": {
      "get": {
        "tags": [
          "Dashboard & Analytics (Module 31)"
        ],
        "summary": "Admin: List All 17 Widget Master Definitions",
        "responses": {
          "200": {
            "description": "Widget master catalog list"
          },
          "403": {
            "description": "Admin privileges required"
          }
        }
      }
    },
    "/api/dashboard/admin/widgets/{widgetKey}": {
      "patch": {
        "tags": [
          "Dashboard & Analytics (Module 31)"
        ],
        "summary": "Admin: Update Widget Master Configuration",
        "parameters": [
          {
            "name": "widgetKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string",
              "example": "ORDER_SUMMARY"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "label": {
                    "type": "string"
                  },
                  "description": {
                    "type": "string"
                  },
                  "applicableRoles": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "refreshIntervalSeconds": {
                    "type": "integer"
                  },
                  "cacheEnabled": {
                    "type": "boolean"
                  },
                  "displayOrder": {
                    "type": "integer"
                  },
                  "active": {
                    "type": "boolean"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Widget configuration updated"
          }
        }
      }
    },
    "/api/dashboard/admin/cache-status": {
      "get": {
        "tags": [
          "Dashboard & Analytics (Module 31)"
        ],
        "summary": "Admin: Get Dashboard Cache Status and Performance Stats",
        "responses": {
          "200": {
            "description": "Cache metrics",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/DashboardCacheStatus"
                }
              }
            }
          }
        }
      }
    },
    "/api/dashboard/admin/cache": {
      "delete": {
        "tags": [
          "Dashboard & Analytics (Module 31)"
        ],
        "summary": "Admin: Clear All Cached Dashboard Entries",
        "responses": {
          "200": {
            "description": "Dashboard cache cleared"
          }
        }
      }
    },
    "/api/reports": {
      "get": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "List Available Report Types",
        "description": "Returns the catalog of 28+ configured reports filtered by the calling user role permissions.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "responses": {
          "200": {
            "description": "Report catalog retrieved successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "count": {
                      "type": "integer",
                      "example": 29
                    },
                    "reports": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/ReportDefinition"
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
    "/api/reports/{reportKey}/columns": {
      "get": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "Get Column Master for Report",
        "description": "Returns all configured columns with their data paths, types, sortable, exportable flags, and display order.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "reportKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string",
              "example": "BILLING_INVOICE_REPORT"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Columns retrieved successfully",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "reportKey": {
                      "type": "string",
                      "example": "BILLING_INVOICE_REPORT"
                    },
                    "count": {
                      "type": "integer",
                      "example": 9
                    },
                    "columns": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/ReportColumn"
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
    "/api/reports/{reportKey}": {
      "get": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "Query Live Report Data",
        "description": "Executes live query over source collection with mandatory startDate & endDate filtering, optional pagination, sorting, and column projection.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "reportKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string",
              "example": "CUSTOMER_ORDER_REPORT"
            }
          },
          {
            "name": "startDate",
            "in": "query",
            "required": true,
            "schema": {
              "type": "string",
              "format": "date",
              "example": "2026-01-01"
            }
          },
          {
            "name": "endDate",
            "in": "query",
            "required": true,
            "schema": {
              "type": "string",
              "format": "date",
              "example": "2026-12-31"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 50
            }
          },
          {
            "name": "sortBy",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "sortDir",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "asc",
                "desc"
              ]
            }
          },
          {
            "name": "columns",
            "in": "query",
            "description": "Comma-separated column keys to project",
            "schema": {
              "type": "string",
              "example": "orderNumber,customerName,grandTotal"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Report data retrieved",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ReportDataResponse"
                }
              }
            }
          },
          "400": {
            "description": "Missing or invalid startDate/endDate"
          },
          "403": {
            "description": "Unauthorized for this report"
          },
          "501": {
            "description": "Report module not yet available (forward reference)"
          }
        }
      }
    },
    "/api/reports/{reportKey}/export": {
      "post": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "Export Report (CSV or Landscape PDF)",
        "description": "Generates export file. If dataset is <= 500 records or async=false, streams download directly. Otherwise enqueues async ReportExportJob.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "reportKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string",
              "example": "BILLING_INVOICE_REPORT"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "startDate",
                  "endDate"
                ],
                "properties": {
                  "format": {
                    "type": "string",
                    "enum": [
                      "EXCEL",
                      "PDF"
                    ],
                    "default": "EXCEL"
                  },
                  "startDate": {
                    "type": "string",
                    "format": "date",
                    "example": "2026-01-01"
                  },
                  "endDate": {
                    "type": "string",
                    "format": "date",
                    "example": "2026-12-31"
                  },
                  "columns": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "filters": {
                    "type": "object"
                  },
                  "async": {
                    "type": "boolean",
                    "default": false
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Direct file stream (text/csv or application/pdf)"
          },
          "202": {
            "description": "Async job queued for large dataset",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ExportJobStatusResponse"
                }
              }
            }
          }
        }
      }
    },
    "/api/reports/export-jobs/{id}": {
      "get": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "Get Export Job Status or Download Result",
        "description": "Polls status of an async background report export job. If download=true and status=COMPLETED, downloads file.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "download",
            "in": "query",
            "schema": {
              "type": "boolean"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Job status object or file download stream",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ExportJobStatusResponse"
                }
              }
            }
          }
        }
      }
    },
    "/api/reports/{reportKey}/templates": {
      "get": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "List Saved Report Templates",
        "description": "Returns templates matching the reportKey that are either owned by the user (PERSONAL) or marked SHARED.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "reportKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Saved templates list",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "templates": {
                      "type": "array",
                      "items": {
                        "$ref": "#/components/schemas/SavedReportTemplate"
                      }
                    }
                  }
                }
              }
            }
          }
        }
      },
      "post": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "Save Report Template",
        "description": "Saves current columns and filter preferences. SHARED scope requires manageReports or admin privileges.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "reportKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "name"
                ],
                "properties": {
                  "name": {
                    "type": "string",
                    "example": "Quarterly Outstanding Summary"
                  },
                  "scope": {
                    "type": "string",
                    "enum": [
                      "PERSONAL",
                      "SHARED"
                    ],
                    "default": "PERSONAL"
                  },
                  "selectedColumns": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "filters": {
                    "type": "object"
                  },
                  "defaultSort": {
                    "type": "object",
                    "properties": {
                      "field": {
                        "type": "string"
                      },
                      "direction": {
                        "type": "integer"
                      }
                    }
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Template created",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "template": {
                      "$ref": "#/components/schemas/SavedReportTemplate"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/reports/{reportKey}/templates/{id}": {
      "delete": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "Delete Saved Template",
        "description": "Deletes a template owned by the user or any shared template if user is admin.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "reportKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Template deleted",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "message": {
                      "type": "string",
                      "example": "Template deleted successfully"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/reports/admin/definitions/{reportKey}": {
      "patch": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "Admin Update Report Definition",
        "description": "Modifies report configuration (label, active status, roles, defaultSort). Requires admin role.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "reportKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "label": {
                    "type": "string"
                  },
                  "active": {
                    "type": "boolean"
                  },
                  "applicableRoles": {
                    "type": "array",
                    "items": {
                      "type": "string"
                    }
                  },
                  "defaultSort": {
                    "type": "object"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Report definition updated"
          }
        }
      }
    },
    "/api/reports/admin/columns/{reportKey}/{columnKey}": {
      "patch": {
        "tags": [
          "Reports (Module 32)"
        ],
        "summary": "Admin Update Report Column",
        "description": "Modifies column configuration (label, visible, sortable, exportable, displayOrder). Requires admin role.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "reportKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "columnKey",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "label": {
                    "type": "string"
                  },
                  "visible": {
                    "type": "boolean"
                  },
                  "sortable": {
                    "type": "boolean"
                  },
                  "exportable": {
                    "type": "boolean"
                  },
                  "displayOrder": {
                    "type": "integer"
                  }
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Column configuration updated"
          }
        }
      }
    },
    "/api/audit-log": {
      "get": {
        "tags": [
          "Audit Logs (Module 33)"
        ],
        "summary": "List Activity Logs (Paginated & Filterable)",
        "description": "Retrieve paginated system activity logs with multi-field filtering by user, module, action, entity, and date range. Super Admin / Management access only.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "userId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "moduleKey",
            "in": "query",
            "schema": {
              "type": "string",
              "example": "BILLING"
            }
          },
          {
            "name": "actionType",
            "in": "query",
            "schema": {
              "type": "string",
              "example": "APPROVE"
            }
          },
          {
            "name": "entityType",
            "in": "query",
            "schema": {
              "type": "string",
              "example": "BillingInvoice"
            }
          },
          {
            "name": "entityId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date",
              "example": "2026-01-01"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date",
              "example": "2026-12-31"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 50
            }
          },
          {
            "name": "sort",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "asc",
                "desc"
              ],
              "default": "desc"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Activity logs retrieved successfully",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ActivityLogResponse"
                }
              }
            }
          },
          "403": {
            "description": "Forbidden: Insufficient privileges"
          }
        }
      }
    },
    "/api/audit-log/{id}": {
      "get": {
        "tags": [
          "Audit Logs (Module 33)"
        ],
        "summary": "Get Activity Log Entry Detail",
        "description": "Returns single activity log entry detail including complete changeSummary and metadata.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Log entry detail retrieved",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "success": {
                      "type": "boolean",
                      "example": true
                    },
                    "data": {
                      "$ref": "#/components/schemas/ActivityLogEntry"
                    }
                  }
                }
              }
            }
          },
          "404": {
            "description": "Activity log entry not found"
          }
        }
      }
    },
    "/api/audit-log/entity/{entityType}/{entityId}": {
      "get": {
        "tags": [
          "Audit Logs (Module 33)"
        ],
        "summary": "Get Entity Lifecycle Timeline",
        "description": "Returns chronological history of all actions performed on a specific entity document across its lifecycle.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "entityType",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string",
              "example": "CoatingRun"
            }
          },
          {
            "name": "entityId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string",
              "example": "6aae2ddfeea5da85e622700d"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Entity lifecycle timeline retrieved",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/EntityTimelineResponse"
                }
              }
            }
          }
        }
      }
    },
    "/api/audit-log/user/{userId}": {
      "get": {
        "tags": [
          "Audit Logs (Module 33)"
        ],
        "summary": "Get User Activity Timeline",
        "description": "Returns chronological history of all mutating actions performed by a specific user across all modules.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "userId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 100
            }
          }
        ],
        "responses": {
          "200": {
            "description": "User activity history retrieved",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/UserTimelineResponse"
                }
              }
            }
          }
        }
      }
    },
    "/api/audit-log/sensitive-changes": {
      "get": {
        "tags": [
          "Audit Logs (Module 33)"
        ],
        "summary": "Sensitive Changes Review View (fullDiffException = true)",
        "description": "Elevated review view filtering specifically to actions with unredacted full diff exceptions (Coating parameter approvals, StickerQR regenerations, Permission changes).",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "page",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "schema": {
              "type": "integer",
              "default": 50
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Sensitive changes list retrieved",
            "content": {
              "application/json": {
                "schema": {
                  "$ref": "#/components/schemas/ActivityLogResponse"
                }
              }
            }
          }
        }
      }
    },
    "/api/audit-log/export": {
      "get": {
        "tags": [
          "Audit Logs (Module 33)"
        ],
        "summary": "Export Activity Logs (CSV or Landscape PDF)",
        "description": "Exports filtered activity logs to CSV or Landscape PDF document stream.",
        "security": [
          {
            "bearerAuth": []
          }
        ],
        "parameters": [
          {
            "name": "format",
            "in": "query",
            "schema": {
              "type": "string",
              "enum": [
                "CSV",
                "PDF"
              ],
              "default": "CSV"
            }
          },
          {
            "name": "userId",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "moduleKey",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "actionType",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "entityType",
            "in": "query",
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "from",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          },
          {
            "name": "to",
            "in": "query",
            "schema": {
              "type": "string",
              "format": "date"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "File stream (text/csv or application/pdf)"
          }
        }
      }
    }
  }
};

// Integrate CRM Module Swagger Definitions
const { crmTags, crmSchemas, crmPaths } = require("./swaggerCrm");

if (Array.isArray(crmTags)) {
  if (!Array.isArray(swaggerDocument.tags)) {
    swaggerDocument.tags = [];
  }
  crmTags.forEach((tag) => {
    const existingIndex = swaggerDocument.tags.findIndex((t) => t.name === tag.name);
    if (existingIndex >= 0) {
      swaggerDocument.tags[existingIndex] = tag;
    } else {
      swaggerDocument.tags.push(tag);
    }
  });
}

if (crmSchemas && typeof crmSchemas === "object") {
  swaggerDocument.components.schemas = {
    ...swaggerDocument.components.schemas,
    ...crmSchemas,
  };
}

// Clean legacy duplicate lead, follow-up, and report paths so each API appears only once in Swagger
if (swaggerDocument.paths && typeof swaggerDocument.paths === "object") {
  Object.keys(swaggerDocument.paths).forEach((key) => {
    if (
      key.startsWith("/api/leads") ||
      key.startsWith("/api/followups") ||
      key === "/api/crm-reports/daily-activity"
    ) {
      delete swaggerDocument.paths[key];
    }
  });
}

if (crmPaths && typeof crmPaths === "object") {
  swaggerDocument.paths = {
    ...swaggerDocument.paths,
    ...crmPaths,
  };
}

// Module 5: Sales Management (Sales Orders, Parameters & Confirmation)
try {
  const { salesOrderTags, salesOrderSchemas, salesOrderPaths } = require('./swaggerSalesOrder');
  if (Array.isArray(salesOrderTags)) {
    swaggerDocument.tags = swaggerDocument.tags || [];
    salesOrderTags.forEach(t => {
      if (!swaggerDocument.tags.some(existing => existing.name === t.name)) {
        swaggerDocument.tags.push(t);
      }
    });
  }
  if (salesOrderSchemas) {
    swaggerDocument.components = swaggerDocument.components || {};
    swaggerDocument.components.schemas = swaggerDocument.components.schemas || {};
    Object.assign(swaggerDocument.components.schemas, salesOrderSchemas);
  }
  if (salesOrderPaths) {
    swaggerDocument.paths = swaggerDocument.paths || {};
    Object.assign(swaggerDocument.paths, salesOrderPaths);
  }
} catch (soErr) {
  console.warn('[Swagger] Could not load swaggerSalesOrder definitions:', soErr.message);
}

try {
  const {
    colourInventoryTags,
    colourInventorySchemas,
    colourInventoryPaths,
  } = require('./swaggerColourInventory');
  if (Array.isArray(colourInventoryTags)) {
    swaggerDocument.tags = swaggerDocument.tags || [];
    colourInventoryTags.forEach(t => {
      if (!swaggerDocument.tags.some(existing => existing.name === t.name)) {
        swaggerDocument.tags.push(t);
      }
    });
  }
  if (colourInventorySchemas) {
    swaggerDocument.components = swaggerDocument.components || {};
    swaggerDocument.components.schemas = swaggerDocument.components.schemas || {};
    Object.assign(swaggerDocument.components.schemas, colourInventorySchemas);
  }
  if (colourInventoryPaths) {
    swaggerDocument.paths = swaggerDocument.paths || {};
    Object.assign(swaggerDocument.paths, colourInventoryPaths);
  }
} catch (ciErr) {
  console.warn('[Swagger] Could not load swaggerColourInventory definitions:', ciErr.message);
}

try {
  const {
    chemicalInventoryTags,
    chemicalInventorySchemas,
    chemicalInventoryPaths,
  } = require('./swaggerChemicalInventory');
  if (Array.isArray(chemicalInventoryTags)) {
    swaggerDocument.tags = swaggerDocument.tags || [];
    chemicalInventoryTags.forEach(t => {
      if (!swaggerDocument.tags.some(existing => existing.name === t.name)) {
        swaggerDocument.tags.push(t);
      }
    });
  }
  if (chemicalInventorySchemas) {
    swaggerDocument.components = swaggerDocument.components || {};
    swaggerDocument.components.schemas = swaggerDocument.components.schemas || {};
    Object.assign(swaggerDocument.components.schemas, chemicalInventorySchemas);
  }
  if (chemicalInventoryPaths) {
    swaggerDocument.paths = swaggerDocument.paths || {};
    Object.assign(swaggerDocument.paths, chemicalInventoryPaths);
  }
} catch (chemErr) {
  console.warn('[Swagger] Could not load swaggerChemicalInventory definitions:', chemErr.message);
}

try {
  const {
    packingMaterialTags,
    packingMaterialSchemas,
    packingMaterialPaths,
  } = require('./swaggerPackingMaterial');
  if (Array.isArray(packingMaterialTags)) {
    swaggerDocument.tags = swaggerDocument.tags || [];
    packingMaterialTags.forEach(t => {
      if (!swaggerDocument.tags.some(existing => existing.name === t.name)) {
        swaggerDocument.tags.push(t);
      }
    });
  }
  if (packingMaterialSchemas) {
    swaggerDocument.components = swaggerDocument.components || {};
    swaggerDocument.components.schemas = swaggerDocument.components.schemas || {};
    Object.assign(swaggerDocument.components.schemas, packingMaterialSchemas);
  }
  if (packingMaterialPaths) {
    swaggerDocument.paths = swaggerDocument.paths || {};
    Object.assign(swaggerDocument.paths, packingMaterialPaths);
  }
} catch (packErr) {
  console.warn('[Swagger] Could not load swaggerPackingMaterial definitions:', packErr.message);
}

try {
  const {
    generalInventoryTags,
    generalInventorySchemas,
    generalInventoryPaths,
  } = require('./swaggerGeneralInventory');
  if (Array.isArray(generalInventoryTags)) {
    swaggerDocument.tags = swaggerDocument.tags || [];
    generalInventoryTags.forEach(t => {
      if (!swaggerDocument.tags.some(existing => existing.name === t.name)) {
        swaggerDocument.tags.push(t);
      }
    });
  }
  if (generalInventorySchemas) {
    swaggerDocument.components = swaggerDocument.components || {};
    swaggerDocument.components.schemas = swaggerDocument.components.schemas || {};
    Object.assign(swaggerDocument.components.schemas, generalInventorySchemas);
  }
  if (generalInventoryPaths) {
    swaggerDocument.paths = swaggerDocument.paths || {};
    Object.assign(swaggerDocument.paths, generalInventoryPaths);
  }
} catch (genErr) {
  console.warn('[Swagger] Could not load swaggerGeneralInventory definitions:', genErr.message);
}

try {
  const {
    vendorTags,
    vendorSchemas,
    vendorPaths,
  } = require('./swaggerVendor');
  if (Array.isArray(vendorTags)) {
    swaggerDocument.tags = swaggerDocument.tags || [];
    vendorTags.forEach(t => {
      if (!swaggerDocument.tags.some(existing => existing.name === t.name)) {
        swaggerDocument.tags.push(t);
      }
    });
  }
  if (vendorSchemas) {
    swaggerDocument.components = swaggerDocument.components || {};
    swaggerDocument.components.schemas = swaggerDocument.components.schemas || {};
    Object.assign(swaggerDocument.components.schemas, vendorSchemas);
  }
  if (vendorPaths) {
    swaggerDocument.paths = swaggerDocument.paths || {};
    Object.assign(swaggerDocument.paths, vendorPaths);
  }
} catch (venErr) {
  console.warn('[Swagger] Could not load swaggerVendor definitions:', venErr.message);
}



// CRM Customer Orders and ERP Sales Orders are kept strictly separated:
// - CRM Orders: /api/crm/orders (and /api/orders)
// - ERP Sales Management: /api/sales-orders

// Add aliases for Communications so they appear under both /api/crm/communications and /api/communications
if (swaggerDocument.paths["/api/crm/communications"]) {
  swaggerDocument.paths["/api/communications"] = swaggerDocument.paths["/api/crm/communications"];
}
if (swaggerDocument.paths["/api/crm/communications/metrics"]) {
  swaggerDocument.paths["/api/communications/metrics"] = swaggerDocument.paths["/api/crm/communications/metrics"];
}
if (swaggerDocument.paths["/api/crm/communications/{id}"]) {
  swaggerDocument.paths["/api/communications/{id}"] = swaggerDocument.paths["/api/crm/communications/{id}"];
}

const setupSwagger = (app) => {
  const options = {
    customSiteTitle: "Niltone API Documentation",
    customCss: ".swagger-ui .topbar { display: none }",
    swaggerOptions: {
      docExpansion: "none",
      filter: true,
      persistAuthorization: true,
    },
  };
  app.get("/api/docs.json", (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.json(swaggerDocument);
  });
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument, options));
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument, options));
};

module.exports = {
  swaggerUi,
  swaggerDocument,
  setupSwagger
};
