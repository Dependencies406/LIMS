/**
 * forceIso7500Rev3Case1.ts
 *
 * Reference Case no. 1 for "Force ISO 7500-1 Rev.3", built into the application
 * (owner ruling R12, Phase 79A): a Validation Dossier runs it, and changing it means
 * a new release, never a Firestore edit.
 *
 * WHERE IT CAME FROM. A copy of FORCE_REV3_REFERENCE_CASE_1
 * (src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts, Phase 78), the
 * Phase 49I sample job against the fixed Force Excel. Its source is a legacy workbook
 * (ADR-018 D6, owner ruling R6): it proves only that LIMS reproduces
 * docs/reference/FORCE_RECORD_FINAL.xlsm, not that the workbook is right.
 *
 * HOW IT WAS MADE. Written out once, on 2026-11-11, as one plain object literal, by a
 * throwaway command that is not kept in the repository: JSON.stringify of the fixture
 * object, so every number is exactly as JSON.stringify writes it, with every character
 * outside ASCII written as a backslash-u escape (this file is ASCII only).
 *
 * WHAT PROVES IT. src/services/__tests__/phase79aDossierStorage.test.ts checks that this
 * object deep-equals the fixture (toStrictEqual). Never edit a value here by hand: change
 * the fixture, write this file out again, and let that test prove the two equal.
 */

import type { ReferenceCase } from '../referenceCaseComparison';

export const FORCE_ISO_7500_REV3_CASE_1: ReferenceCase = {
  "id": "force-iso-7500-1-rev3-case-1",
  "title": "Force ISO 7500-1 Rev.3, Reference Case no. 1: the Phase 49I sample job (Tension and Compression, 10 points each) against the fixed Force Excel",
  "source": "legacy-workbook",
  "sourceNote": "docs/reference/FORCE_RECORD_FINAL.xlsm (275,266 bytes, saved 2026-10-11, the 4 fixes applied). Calculated values: docs/completed/PHASE_49I_EXCEL_VALUES.md. Printed table text, UncBudget values and report texts: docs/completed/PHASE_78_WORKBOOK_VALUES.md.",
  "tolerance": {
    "relative": 1e-9,
    "absolute": 1e-12
  },
  "inputs": {
    "uucResolution": "0.01",
    "uucUnit": "N",
    "recordInputs": {
      "INS1": true,
      "INS2": true,
      "INS3": true,
      "INS4": true,
      "INS5": true,
      "INS6": true,
      "TENS": true,
      "COMP": true,
      "REV": true
    },
    "environment": [
      {
        "roundIndex": 1,
        "temperatureC": 25
      },
      {
        "roundIndex": 2,
        "temperatureC": 25.3
      },
      {
        "roundIndex": 3,
        "temperatureC": 25
      },
      {
        "roundIndex": 4,
        "temperatureC": 25.3
      },
      {
        "roundIndex": 5,
        "temperatureC": 25.1
      },
      {
        "roundIndex": 6,
        "temperatureC": 25.4
      },
      {
        "roundIndex": 7,
        "temperatureC": 25.1
      },
      {
        "roundIndex": 8,
        "temperatureC": 25.4
      },
      {
        "roundIndex": 9,
        "temperatureC": 25.3
      },
      {
        "roundIndex": 10,
        "temperatureC": 25.6
      },
      {
        "roundIndex": 11,
        "temperatureC": 25.3
      },
      {
        "roundIndex": 12,
        "temperatureC": 25.6
      },
      {
        "roundIndex": 13,
        "temperatureC": 25.4
      },
      {
        "roundIndex": 14,
        "temperatureC": 25.7
      },
      {
        "roundIndex": 15,
        "temperatureC": 25.4
      },
      {
        "roundIndex": 16,
        "temperatureC": 25.7
      }
    ],
    "standards": {
      "CAL-FRC-003::compressive-2-20-kn": {
        "coefficients": [
          0,
          9.9831413318964,
          -0.0016770717245,
          0.0009699434692
        ],
        "outputUnit": "kN",
        "constants": {
          "k1": 0.01,
          "k2": 0.13,
          "k3": 0.02,
          "k4": 0.13
        }
      },
      "CAL-FRC-003::tensile-2-20-kn": {
        "coefficients": [
          0,
          -9.9843932910607,
          -0.0016699665217,
          -0.001309719197
        ],
        "outputUnit": "kN",
        "constants": {
          "k1": 0.01,
          "k2": 0.13,
          "k3": 0.02,
          "k4": 0.13
        }
      },
      "CAL-FRC-004::compressive-10-100-kn": {
        "coefficients": [
          0,
          125.01865267365,
          0.0229839330505,
          -0.0346514574026
        ],
        "outputUnit": "kN",
        "constants": {
          "k1": 0.01,
          "k2": 0.11,
          "k3": 0.02,
          "k4": 0.11
        }
      },
      "CAL-FRC-004::tensile-10-100-kn": {
        "coefficients": [
          0,
          -125.01507375942,
          -0.0013649195817,
          0.0138082758396
        ],
        "outputUnit": "kN",
        "constants": {
          "k1": 0.01,
          "k2": 0.11,
          "k3": 0.02,
          "k4": 0.11
        }
      }
    },
    "directions": {
      "T": {
        "rows": [
          {
            "M_STD": "CAL-FRC-003::tensile-2-20-kn",
            "M_PT": 0,
            "M_U1": 0,
            "M_S1": 0,
            "M_U2": 0,
            "M_S2": 0,
            "M_U3": 0,
            "M_S3": 0,
            "M_U3R": null,
            "M_S3R": null
          },
          {
            "M_STD": "CAL-FRC-003::tensile-2-20-kn",
            "M_PT": 2,
            "M_U1": 2,
            "M_S1": -0.20028,
            "M_U2": 2,
            "M_S2": -0.20032,
            "M_U3": 2,
            "M_S3": -0.20036,
            "M_U3R": 2,
            "M_S3R": -0.2002
          },
          {
            "M_STD": "CAL-FRC-003::tensile-2-20-kn",
            "M_PT": 5,
            "M_U1": 5.01,
            "M_S1": -0.50071,
            "M_U2": 5.01,
            "M_S2": -0.50081,
            "M_U3": 5.01,
            "M_S3": -0.50091,
            "M_U3R": 5,
            "M_S3R": -0.50051
          },
          {
            "M_STD": "CAL-FRC-003::tensile-2-20-kn",
            "M_PT": 10,
            "M_U1": 10.02,
            "M_S1": -1.0014,
            "M_U2": 10.02,
            "M_S2": -1.0016,
            "M_U3": 10.03,
            "M_S3": -1.0018,
            "M_U3R": 10.02,
            "M_S3R": -1.001
          },
          {
            "M_STD": "CAL-FRC-003::tensile-2-20-kn",
            "M_PT": 15,
            "M_U1": 15.05,
            "M_S1": -1.50198,
            "M_U2": 15.05,
            "M_S2": -1.50228,
            "M_U3": 15.06,
            "M_S3": -1.50258,
            "M_U3R": 15.04,
            "M_S3R": -1.50138
          },
          {
            "M_STD": "CAL-FRC-004::tensile-10-100-kn",
            "M_PT": 20,
            "M_U1": 20.09,
            "M_S1": -0.15995,
            "M_U2": 20.09,
            "M_S2": -0.15998,
            "M_U3": 20.09,
            "M_S3": -0.16001,
            "M_U3R": 20.08,
            "M_S3R": -0.15989
          },
          {
            "M_STD": "CAL-FRC-004::tensile-10-100-kn",
            "M_PT": 25,
            "M_U1": 25.13,
            "M_S1": -0.19994,
            "M_U2": 25.14,
            "M_S2": -0.19998,
            "M_U3": 25.14,
            "M_S3": -0.20002,
            "M_U3R": 25.12,
            "M_S3R": -0.19986
          },
          {
            "M_STD": "CAL-FRC-004::tensile-10-100-kn",
            "M_PT": 30,
            "M_U1": 30.22,
            "M_S1": -0.23993,
            "M_U2": 30.22,
            "M_S2": -0.23997,
            "M_U3": 30.23,
            "M_S3": -0.24002,
            "M_U3R": 30.21,
            "M_S3R": -0.23983
          },
          {
            "M_STD": "CAL-FRC-004::tensile-10-100-kn",
            "M_PT": 40,
            "M_U1": 40.37,
            "M_S1": -0.3199,
            "M_U2": 40.38,
            "M_S2": -0.31997,
            "M_U3": 40.39,
            "M_S3": -0.32003,
            "M_U3R": 40.36,
            "M_S3R": -0.31977
          },
          {
            "M_STD": "CAL-FRC-004::tensile-10-100-kn",
            "M_PT": 50,
            "M_U1": 50.79,
            "M_S1": -0.39988,
            "M_U2": 50.8,
            "M_S2": -0.39996,
            "M_U3": 50.81,
            "M_S3": -0.40004,
            "M_U3R": 50.77,
            "M_S3R": -0.39972
          }
        ],
        "reportUnit": "kN",
        "inputs": {
          "Z1": "0.02",
          "Z2": "0.02",
          "Z3": "0.03"
        }
      },
      "C": {
        "rows": [
          {
            "M_STD": "CAL-FRC-003::compressive-2-20-kn",
            "M_PT": 0,
            "M_U1": 0,
            "M_S1": 0,
            "M_U2": 0,
            "M_S2": 0,
            "M_U3": 0,
            "M_S3": 0,
            "M_U3R": null,
            "M_S3R": null
          },
          {
            "M_STD": "CAL-FRC-003::compressive-2-20-kn",
            "M_PT": 2,
            "M_U1": 2,
            "M_S1": 0.2003,
            "M_U2": 2,
            "M_S2": 0.20034,
            "M_U3": 2,
            "M_S3": 0.20038,
            "M_U3R": 2,
            "M_S3R": 0.20022
          },
          {
            "M_STD": "CAL-FRC-003::compressive-2-20-kn",
            "M_PT": 5,
            "M_U1": 5.01,
            "M_S1": 0.50077,
            "M_U2": 5.01,
            "M_S2": 0.50087,
            "M_U3": 5.01,
            "M_S3": 0.50097,
            "M_U3R": 5,
            "M_S3R": 0.50057
          },
          {
            "M_STD": "CAL-FRC-003::compressive-2-20-kn",
            "M_PT": 10,
            "M_U1": 10.02,
            "M_S1": 1.00156,
            "M_U2": 10.02,
            "M_S2": 1.00176,
            "M_U3": 10.03,
            "M_S3": 1.00196,
            "M_U3R": 10.02,
            "M_S3R": 1.00116
          },
          {
            "M_STD": "CAL-FRC-003::compressive-2-20-kn",
            "M_PT": 15,
            "M_U1": 15.05,
            "M_S1": 1.50228,
            "M_U2": 15.05,
            "M_S2": 1.50258,
            "M_U3": 15.06,
            "M_S3": 1.50288,
            "M_U3R": 15.04,
            "M_S3R": 1.50168
          },
          {
            "M_STD": "CAL-FRC-004::compressive-10-100-kn",
            "M_PT": 20,
            "M_U1": 20.09,
            "M_S1": 0.15994,
            "M_U2": 20.09,
            "M_S2": 0.15997,
            "M_U3": 20.09,
            "M_S3": 0.16,
            "M_U3R": 20.08,
            "M_S3R": 0.15988
          },
          {
            "M_STD": "CAL-FRC-004::compressive-10-100-kn",
            "M_PT": 25,
            "M_U1": 25.13,
            "M_S1": 0.19993,
            "M_U2": 25.14,
            "M_S2": 0.19997,
            "M_U3": 25.14,
            "M_S3": 0.20001,
            "M_U3R": 25.12,
            "M_S3R": 0.19985
          },
          {
            "M_STD": "CAL-FRC-004::compressive-10-100-kn",
            "M_PT": 30,
            "M_U1": 30.22,
            "M_S1": 0.23991,
            "M_U2": 30.22,
            "M_S2": 0.23996,
            "M_U3": 30.23,
            "M_S3": 0.24001,
            "M_U3R": 30.21,
            "M_S3R": 0.23981
          },
          {
            "M_STD": "CAL-FRC-004::compressive-10-100-kn",
            "M_PT": 40,
            "M_U1": 40.37,
            "M_S1": 0.31988,
            "M_U2": 40.38,
            "M_S2": 0.31994,
            "M_U3": 40.39,
            "M_S3": 0.32001,
            "M_U3R": 40.36,
            "M_S3R": 0.31975
          },
          {
            "M_STD": "CAL-FRC-004::compressive-10-100-kn",
            "M_PT": 50,
            "M_U1": 50.79,
            "M_S1": 0.39985,
            "M_U2": 50.8,
            "M_S2": 0.39993,
            "M_U3": 50.81,
            "M_S3": 0.40001,
            "M_U3R": 50.77,
            "M_S3R": 0.39969
          }
        ],
        "reportUnit": "kN",
        "inputs": {
          "Z1": "0.02",
          "Z2": "0.02",
          "Z3": "0.03"
        }
      }
    }
  },
  "expected": {
    "T": {
      "rows": [
        {
          "M_F1": {
            "stored": 0,
            "reported": "0.00"
          },
          "M_F2": {
            "stored": 0,
            "reported": "0.00"
          },
          "M_F3": {
            "stored": 0,
            "reported": "0.00"
          },
          "M_F3R": {
            "stored": "-",
            "reported": "-"
          },
          "M_Q1": {
            "stored": "-"
          },
          "M_Q2": {
            "stored": "-"
          },
          "M_Q3": {
            "stored": "-"
          },
          "M_QM": {
            "stored": "-",
            "reported": "-"
          },
          "M_B": {
            "stored": "-",
            "reported": "-"
          },
          "M_V": {
            "stored": "-",
            "reported": "-"
          },
          "M_A": {
            "stored": "-",
            "reported": "-"
          },
          "M_CLS": {
            "stored": "-",
            "reported": "-"
          },
          "M_UREP": {
            "stored": "-"
          },
          "M_AZ": {
            "stored": "-"
          },
          "M_AF": {
            "stored": "-"
          },
          "M_URES": {
            "stored": "-"
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": "-"
          },
          "M_NU": {
            "stored": "-"
          },
          "M_K": {
            "stored": "-",
            "reported": "-"
          },
          "M_U": {
            "stored": "-"
          },
          "M_CMC": {
            "stored": "-"
          },
          "M_REPU": {
            "stored": "-",
            "reported": "-"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": "-"
          },
          "M_HREP": {
            "stored": "-"
          },
          "M_ERES": {
            "stored": "-"
          },
          "M_MRES": {
            "stored": "-"
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "0"
          }
        },
        {
          "M_F1": {
            "stored": 1.9996178243273723,
            "reported": "2.00"
          },
          "M_F2": {
            "stored": 2.000017179604997,
            "reported": "2.00"
          },
          "M_F3": {
            "stored": 2.0004165348797973,
            "reported": "2.00"
          },
          "M_F3R": {
            "stored": 1.998819113763644,
            "reported": "2.00"
          },
          "M_Q1": {
            "stored": 0.019112435785385
          },
          "M_Q2": {
            "stored": -0.0008589728714290326
          },
          "M_Q3": {
            "stored": -0.020822407360395624
          },
          "M_QM": {
            "stored": -0.0008563148154798854,
            "reported": "-0.001"
          },
          "M_B": {
            "stored": 0.03993484314578062,
            "reported": "0.040"
          },
          "M_V": {
            "stored": 0.05990277746756952,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.0005,
            "reported": "0.0005"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.01152819629673945
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.0005
          },
          "M_URES": {
            "stored": 0.0002889059824002727
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": 0.10064781555763057
          },
          "M_NU": {
            "stored": 11619.888432824853
          },
          "M_K": {
            "stored": 2.000217632085853,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.2013175353092975
          },
          "M_CMC": {
            "stored": 0.21,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.21,
            "exact": true,
            "reported": "0.21"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.019967421705580104
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.0005003998401278721
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "2"
          }
        },
        {
          "M_F1": {
            "stored": 4.999031299934427,
            "reported": "5.00"
          },
          "M_F2": {
            "stored": 5.00002967054083,
            "reported": "5.00"
          },
          "M_F3": {
            "stored": 5.001028041153187,
            "reported": "5.00"
          },
          "M_F3R": {
            "stored": 4.99703455873946,
            "reported": "5.00"
          },
          "M_Q1": {
            "stored": 0.2194165110691942
          },
          "M_Q2": {
            "stored": 0.19940540589015232
          },
          "M_Q3": {
            "stored": 0.17940229034875732
          },
          "M_QM": {
            "stored": 0.19940806910270129,
            "reported": "0.199"
          },
          "M_B": {
            "stored": 0.040014220720436866,
            "reported": "0.040"
          },
          "M_V": {
            "stored": 0.059901880602826044,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00020000000000000004,
            "reported": "0.0002"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.011551110628932116
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00020000000000000004
          },
          "M_URES": {
            "stored": 0.00011604596790352808
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": 0.10065009499959994
          },
          "M_NU": {
            "stored": 11529.003716213298
          },
          "M_K": {
            "stored": 2.0002193121095764,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.2013222637838633
          },
          "M_CMC": {
            "stored": 0.26,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.26,
            "exact": true,
            "reported": "0.26"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.020007110493159314
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00020099751242241783
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "5"
          }
        },
        {
          "M_F1": {
            "stored": 9.99801202368946,
            "reported": "10.00"
          },
          "M_F2": {
            "stored": 10.00000902154987,
            "reported": "10.00"
          },
          "M_F3": {
            "stored": 10.002006019591512,
            "reported": "10.00"
          },
          "M_F3R": {
            "stored": 9.994018028512107,
            "reported": "9.99"
          },
          "M_Q1": {
            "stored": 0.219923483372908
          },
          "M_Q2": {
            "stored": 0.19990960415185938
          },
          "M_Q3": {
            "stored": 0.2798836588745745
          },
          "M_QM": {
            "stored": 0.2332389154664473,
            "reported": "0.233"
          },
          "M_B": {
            "stored": 0.07997405472271513,
            "reported": "0.080"
          },
          "M_V": {
            "stored": 0.05990987693337576,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00010000000000000002,
            "reported": "0.0001"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.02402733100780722
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00010000000000000002
          },
          "M_URES": {
            "stored": 0.00005887840577551899
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": 0.10283149372651065
          },
          "M_NU": {
            "stored": 670.9844378086087
          },
          "M_K": {
            "stored": 2.0037406308201047,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.2060476421077321
          },
          "M_CMC": {
            "stored": 0.26,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.26,
            "exact": true,
            "reported": "0.26"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.04161655807579722
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00010198039027185571
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "10"
          }
        },
        {
          "M_F1": {
            "stored": 14.997029514288364,
            "reported": "15.00"
          },
          "M_F2": {
            "stored": 15.00002598689052,
            "reported": "15.00"
          },
          "M_F3": {
            "stored": 15.00302246025457,
            "reported": "15.00"
          },
          "M_F3R": {
            "stored": 14.991036571368872,
            "reported": "14.99"
          },
          "M_Q1": {
            "stored": 0.3532065177385184
          },
          "M_Q2": {
            "stored": 0.33315951021122175
          },
          "M_Q3": {
            "stored": 0.37977374156689553
          },
          "M_QM": {
            "stored": 0.3553799231722119,
            "reported": "0.355"
          },
          "M_B": {
            "stored": 0.046614231355673774,
            "reported": "0.047"
          },
          "M_V": {
            "stored": 0.059929334677932995,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00006666666666666667,
            "reported": "0.0001"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.01350017789517946
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00006666666666666667
          },
          "M_URES": {
            "stored": 0.00004018475848894473
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": 0.10089230108395936
          },
          "M_NU": {
            "stored": 6238.844185265343
          },
          "M_K": {
            "stored": 2.000403293364395,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.20182529136346442
          },
          "M_CMC": {
            "stored": 0.26,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.26,
            "exact": true,
            "reported": "0.26"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.02338299402566909
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00006960204339273701
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "15"
          }
        },
        {
          "M_F1": {
            "stored": 19.996069622022613,
            "reported": "20.00"
          },
          "M_F2": {
            "stored": 19.999820029334686,
            "reported": "20.00"
          },
          "M_F3": {
            "stored": 20.00357043663237,
            "reported": "20.00"
          },
          "M_F3R": {
            "stored": 19.988568807355325,
            "reported": "19.99"
          },
          "M_Q1": {
            "stored": 0.46974420350055845
          },
          "M_Q2": {
            "stored": 0.4509039108004141
          },
          "M_Q3": {
            "stored": 0.43207068278847083
          },
          "M_QM": {
            "stored": 0.4509062656964811,
            "reported": "0.451"
          },
          "M_B": {
            "stored": 0.03767352071208763,
            "reported": "0.038"
          },
          "M_V": {
            "stored": 0.05625661609988578,
            "reported": "0.056"
          },
          "M_A": {
            "stored": 0.00005000000000000001,
            "reported": "0.0001"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.010875408725961759
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00005000000000000001
          },
          "M_URES": {
            "stored": 0.00003109126351029606
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.08552938373227877
          },
          "M_NU": {
            "stored": 7650.838163240919
          },
          "M_K": {
            "stored": 2.000329294660243,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.17108693183391446
          },
          "M_CMC": {
            "stored": 0.26,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.26,
            "exact": true,
            "reported": "0.26"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.01883676046644368
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00005385164807134505
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "20"
          }
        },
        {
          "M_F1": {
            "stored": 24.99534891661137,
            "reported": "25.00"
          },
          "M_F2": {
            "stored": 25.000349431474184,
            "reported": "25.00"
          },
          "M_F3": {
            "stored": 25.005349946306126,
            "reported": "25.01"
          },
          "M_F3R": {
            "stored": 24.985347886793132,
            "reported": "24.99"
          },
          "M_Q1": {
            "stored": 0.5387045559469873
          },
          "M_Q2": {
            "stored": 0.558594466483749
          },
          "M_Q3": {
            "stored": 0.5384849801462741
          },
          "M_QM": {
            "stored": 0.5452613341923368,
            "reported": "0.545"
          },
          "M_B": {
            "stored": 0.02010948633747489,
            "reported": "0.020"
          },
          "M_V": {
            "stored": 0.060005339972887956,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00004,
            "reported": "0.0000"
          },
          "M_CLS": {
            "stored": 1,
            "exact": true,
            "reported": "1"
          },
          "M_UREP": {
            "stored": 0.006666867478016161
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00004
          },
          "M_URES": {
            "stored": 0.00002581988897471612
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.08509669669638238
          },
          "M_NU": {
            "stored": 53087.651500713524
          },
          "M_K": {
            "stored": 2.000049537643943,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.17019760888262642
          },
          "M_CMC": {
            "stored": 0.26,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.26,
            "exact": true,
            "reported": "0.26"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.011547353199252576
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.0000447213595499958
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "25"
          }
        },
        {
          "M_F1": {
            "stored": 29.99459735495533,
            "reported": "29.99"
          },
          "M_F2": {
            "stored": 29.999597836301668,
            "reported": "30.00"
          },
          "M_F3": {
            "stored": 30.005848437933725,
            "reported": "30.01"
          },
          "M_F3R": {
            "stored": 29.982096151431232,
            "reported": "29.98"
          },
          "M_Q1": {
            "stored": 0.7514774823521038
          },
          "M_Q2": {
            "stored": 0.734683727765271
          },
          "M_Q3": {
            "stored": 0.7470262423338142
          },
          "M_QM": {
            "stored": 0.7443958174837296,
            "reported": "0.744"
          },
          "M_B": {
            "stored": 0.016793754586832743,
            "reported": "0.017"
          },
          "M_V": {
            "stored": 0.05972794315356563,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.000033333333333333335,
            "reported": "0.0000"
          },
          "M_CLS": {
            "stored": 1,
            "exact": true,
            "reported": "1"
          },
          "M_UREP": {
            "stored": 0.005023176267716412
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.000033333333333333335
          },
          "M_URES": {
            "stored": 0.00002244334430747129
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.08498372081475519
          },
          "M_NU": {
            "stored": 163854.8458752171
          },
          "M_K": {
            "stored": 2.0000177015435496,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.1699689459725454
          },
          "M_CMC": {
            "stored": 0.26,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.26,
            "exact": true,
            "reported": "0.26"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.008700396511059031
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00003887301263230201
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "30"
          }
        },
        {
          "M_F1": {
            "stored": 39.99173036968948,
            "reported": "39.99"
          },
          "M_F2": {
            "stored": 40.0004810669041,
            "reported": "40.00"
          },
          "M_F3": {
            "stored": 40.007981664402614,
            "reported": "40.01"
          },
          "M_F3R": {
            "stored": 39.97547907448228,
            "reported": "39.98"
          },
          "M_Q1": {
            "stored": 0.945869625579452
          },
          "M_Q2": {
            "stored": 0.9487859220020874
          },
          "M_Q3": {
            "stored": 0.9548553056284002
          },
          "M_QM": {
            "stored": 0.9498369510699799,
            "reported": "0.950"
          },
          "M_B": {
            "stored": 0.008985680048948175,
            "reported": "0.009"
          },
          "M_V": {
            "stored": 0.06146313238620484,
            "reported": "0.061"
          },
          "M_A": {
            "stored": 0.000025000000000000005,
            "reported": "0.0000"
          },
          "M_CLS": {
            "stored": 1,
            "exact": true,
            "reported": "1"
          },
          "M_UREP": {
            "stored": 0.0026466398862005146
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.000025000000000000005
          },
          "M_URES": {
            "stored": 0.000018484227510682363
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.08487641041157369
          },
          "M_NU": {
            "stored": 1000000
          },
          "M_K": {
            "stored": 2.000004943901285,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.16975324044374188
          },
          "M_CMC": {
            "stored": 0.26,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.26,
            "exact": true,
            "reported": "0.26"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.004584114752237602
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.000032015621187164245
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "40"
          }
        },
        {
          "M_F1": {
            "stored": 49.989926504260794,
            "reported": "49.99"
          },
          "M_F2": {
            "stored": 49.999927092798444,
            "reported": "50.00"
          },
          "M_F3": {
            "stored": 50.009927681106554,
            "reported": "50.01"
          },
          "M_F3R": {
            "stored": 49.96992532649703,
            "reported": "49.97"
          },
          "M_Q1": {
            "stored": 1.6004694379196822
          },
          "M_Q2": {
            "stored": 1.600148147649576
          },
          "M_Q3": {
            "stored": 1.599826986343978
          },
          "M_QM": {
            "stored": 1.6001481906377455,
            "reported": "1.600"
          },
          "M_B": {
            "stored": 0.0006424515757041949,
            "reported": "0.001"
          },
          "M_V": {
            "stored": 0.060003619943810156,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00002,
            "reported": "0.0000"
          },
          "M_CLS": {
            "stored": 2,
            "exact": true,
            "reported": "2"
          },
          "M_UREP": {
            "stored": 0.00018545979633259938
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00002
          },
          "M_URES": {
            "stored": 0.000016329931618554523
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.08483533852117715
          },
          "M_NU": {
            "stored": 1000000
          },
          "M_K": {
            "stored": 2.000004943901285,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.16967109645989342
          },
          "M_CMC": {
            "stored": 0.26,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.26,
            "exact": true,
            "reported": "0.26"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.00032122579000943825
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.000028284271247461902
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "50"
          }
        }
      ],
      "summary": {
        "FN": {
          "stored": 50
        },
        "F0": {
          "stored": 0.06
        },
        "F0CLSN": {
          "stored": 1,
          "exact": true
        },
        "WORSTN": {
          "stored": 2,
          "exact": true
        },
        "CLS": {
          "stored": 2,
          "exact": true
        },
        "LLV": {
          "stored": 0.001,
          "deviation": "Not taken from the workbook (Report A77 prints '1 kN'). Owner decision 2026-10-11: r is converted to the reporting unit first; class 2 gives 100 x 0.00001 kN."
        }
      },
      "texts": {
        "MODE": {
          "text": "Tension and Compression",
          "deviation": "Both directions ticked: one phrase, on the Tension sentence; Compression is empty (forceIso7500CertificateTemplate.ts:101). The Tension text equals Report G18."
        },
        "RANGE": {
          "text": "Tension: 2-50 kN",
          "deviation": "Report G19 is one cell for both directions ('2-50 kN'); LIMS prints one sentence per direction with its name (Phase 50D2/50D2B)."
        },
        "ENV": {
          "text": "Tension: Temperature 25.2 \u00B1 0.2 \u00B0C",
          "deviation": "Report G27 is one cell for both directions ('Temperature 25.4 +/- 0.4 degC'); LIMS prints one sentence per direction (Phase 50D2/50D2B)."
        },
        "RES": {
          "text": "Machine Resolution, r:   0.01 N",
          "deviation": "Report A76/A164 print '0.01 kN'; LIMS prints the unit as recorded, '0.01 N'."
        },
        "LLV": {
          "text": "The Lower Limit of Verification = r \u00D7 100 = 0.001 kN for class 2",
          "deviation": "Report A77/A165 print '= 1 kN'; LIMS converts r to the reporting unit, '= 0.001 kN' (owner decision 2026-10-11)."
        },
        "FN": {
          "text": "F\u2099 = maximum force of the calibrated range = 50 kN.",
          "deviation": "Report A103/A191 have a second sentence; removed (owner 2026-10-18)."
        },
        "RESID": {
          "text": "Residual force after unloading (mean of machine readings) = 0.02333 kN",
          "deviation": "Report A152/A241 print '(mean of reference readings) = 0.01 kN'; LIMS prints the mean of Z1-Z3 in the reporting unit (Phase 50H1 correction)."
        },
        "F0": {
          "text": "Relative zero error, f\u2080 = 0.0600 % (maximum permissible for class 1 = \u00B10.1 %)  \u2192  Class 1"
        },
        "REV": {
          "text": "Reversibility error, v:  determined from the decreasing-force series (Run 3\u2032); values listed in the table above."
        },
        "WORST": {
          "text": "Worst-case point class (q\u0304, b, v, a) = 2"
        },
        "F0CLS": {
          "text": "Zero error class (f\u2080) = 1"
        },
        "OVERALL": {
          "text": "Overall class of the calibrated range (Tension) = 2"
        },
        "REM": {
          "text": "Remark:  Points within 20\u2013100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information."
        },
        "DFN": {
          "text": "50"
        },
        "DUNIT": {
          "text": "kN",
          "deviation": "UncBudget E4 / E29 print a fixed 'N'; LIMS prints the reporting unit (owner 2026-10-21)."
        },
        "DRES": {
          "text": "0.01 N",
          "deviation": "RawData H13 / H39 print r converted, '0.00001'; LIMS prints r as recorded (owner 2026-10-21)."
        },
        "DDT": {
          "text": "0.4"
        },
        "DTS1": {
          "text": "25"
        },
        "DTS2": {
          "text": "25"
        },
        "DTS3": {
          "text": "25.1"
        },
        "DTS4": {
          "text": "25.1"
        },
        "DTE1": {
          "text": "25.3"
        },
        "DTE2": {
          "text": "25.3"
        },
        "DTE3": {
          "text": "25.4"
        },
        "DTE4": {
          "text": "25.4"
        },
        "DZ1": {
          "text": "0.02",
          "deviation": "RelErr B44 / B76 print 5 decimals ('0.02000'); LIMS prints as typed (owner 2026-10-21)."
        },
        "DZ2": {
          "text": "0.02",
          "deviation": "RelErr E44 / E76 print 5 decimals; LIMS prints as typed (owner 2026-10-21)."
        },
        "DZ3": {
          "text": "0.03",
          "deviation": "RelErr H44 / H76 print 5 decimals; LIMS prints as typed (owner 2026-10-21)."
        },
        "DF0": {
          "text": "0.060"
        },
        "DF0CLS": {
          "text": "1",
          "deviation": "RelErr D50 / D82 print '1.0'; LIMS prints '1', as on the certificate (owner 2026-10-21)."
        },
        "DWORST": {
          "text": "2",
          "deviation": "RelErr D49 / D81 print '2.0'; LIMS prints '2' (owner 2026-10-21)."
        },
        "DOVERALL": {
          "text": "2",
          "deviation": "RelErr D51 / D83 print '2.0'; LIMS prints '2' (owner 2026-10-21)."
        }
      }
    },
    "C": {
      "rows": [
        {
          "M_F1": {
            "stored": 0,
            "reported": "0.00"
          },
          "M_F2": {
            "stored": 0,
            "reported": "0.00"
          },
          "M_F3": {
            "stored": 0,
            "reported": "0.00"
          },
          "M_F3R": {
            "stored": "-",
            "reported": "-"
          },
          "M_Q1": {
            "stored": "-"
          },
          "M_Q2": {
            "stored": "-"
          },
          "M_Q3": {
            "stored": "-"
          },
          "M_QM": {
            "stored": "-",
            "reported": "-"
          },
          "M_B": {
            "stored": "-",
            "reported": "-"
          },
          "M_V": {
            "stored": "-",
            "reported": "-"
          },
          "M_A": {
            "stored": "-",
            "reported": "-"
          },
          "M_CLS": {
            "stored": "-",
            "reported": "-"
          },
          "M_UREP": {
            "stored": "-"
          },
          "M_AZ": {
            "stored": "-"
          },
          "M_AF": {
            "stored": "-"
          },
          "M_URES": {
            "stored": "-"
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": "-"
          },
          "M_NU": {
            "stored": "-"
          },
          "M_K": {
            "stored": "-",
            "reported": "-"
          },
          "M_U": {
            "stored": "-"
          },
          "M_CMC": {
            "stored": "-"
          },
          "M_REPU": {
            "stored": "-",
            "reported": "-"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": "-"
          },
          "M_HREP": {
            "stored": "-"
          },
          "M_ERES": {
            "stored": "-"
          },
          "M_MRES": {
            "stored": "-"
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "0"
          }
        },
        {
          "M_F1": {
            "stored": 1.9995637190284472,
            "reported": "2.00"
          },
          "M_F2": {
            "stored": 1.9999630224762812,
            "reported": "2.00"
          },
          "M_F3": {
            "stored": 2.000362325920614,
            "reported": "2.00"
          },
          "M_F3R": {
            "stored": 1.998765112122274,
            "reported": "2.00"
          },
          "M_Q1": {
            "stored": 0.02181880814304903
          },
          "M_Q2": {
            "stored": 0.0018489103700065576
          },
          "M_Q3": {
            "stored": -0.018113014623351346
          },
          "M_QM": {
            "stored": 0.0018515679632347473,
            "reported": "0.002"
          },
          "M_B": {
            "stored": 0.03993182276640038,
            "reported": "0.040"
          },
          "M_V": {
            "stored": 0.05989662505647753,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.0005,
            "reported": "0.0005"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.011527324388294452
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.0005
          },
          "M_URES": {
            "stored": 0.0002889059824002727
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": 0.10064771569300336
          },
          "M_NU": {
            "stored": 11623.358339327857
          },
          "M_K": {
            "stored": 2.000217558022193,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.20131732810397113
          },
          "M_CMC": {
            "stored": 0.59,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.59,
            "exact": true,
            "reported": "0.59"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.01996591151585382
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.0005003998401278721
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "2"
          }
        },
        {
          "M_F1": {
            "stored": 4.998958928442137,
            "reported": "5.00"
          },
          "M_F2": {
            "stored": 4.999957147577677,
            "reported": "5.00"
          },
          "M_F3": {
            "stored": 5.000955366708824,
            "reported": "5.00"
          },
          "M_F3R": {
            "stored": 4.996962490157857,
            "reported": "5.00"
          },
          "M_Q1": {
            "stored": 0.22086741891483375
          },
          "M_Q2": {
            "stored": 0.20085876990341783
          },
          "M_Q3": {
            "stored": 0.1808581086603144
          },
          "M_QM": {
            "stored": 0.20086143249285535,
            "reported": "0.201"
          },
          "M_B": {
            "stored": 0.04000931025451934,
            "reported": "0.040"
          },
          "M_V": {
            "stored": 0.05989366168480624,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00020000000000000004,
            "reported": "0.0002"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.011549693099495958
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00020000000000000004
          },
          "M_URES": {
            "stored": 0.00011604596790352808
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": 0.10064993232664993
          },
          "M_NU": {
            "stored": 11534.590148794017
          },
          "M_K": {
            "stored": 2.0002192180868597,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.20132192893890705
          },
          "M_CMC": {
            "stored": 0.29,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.29,
            "exact": true,
            "reported": "0.29"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.02000465526015466
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00020099751242241783
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "5"
          }
        },
        {
          "M_F1": {
            "stored": 9.998007213994239,
            "reported": "10.00"
          },
          "M_F2": {
            "stored": 10.000003754218165,
            "reported": "10.00"
          },
          "M_F3": {
            "stored": 10.002000294541125,
            "reported": "10.00"
          },
          "M_F3R": {
            "stored": 9.994014133843285,
            "reported": "9.99"
          },
          "M_Q1": {
            "stored": 0.21997169570930178
          },
          "M_Q2": {
            "stored": 0.19996238274810563
          },
          "M_Q3": {
            "stored": 0.2799410581317064
          },
          "M_QM": {
            "stored": 0.23329171219637126,
            "reported": "0.233"
          },
          "M_B": {
            "stored": 0.07997867538360076,
            "reported": "0.080"
          },
          "M_V": {
            "stored": 0.059896181592386466,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00010000000000000002,
            "reported": "0.0001"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.024029247862002685
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00010000000000000002
          },
          "M_URES": {
            "stored": 0.00005887840577551899
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": 0.10283194163041086
          },
          "M_NU": {
            "stored": 670.7820479159777
          },
          "M_K": {
            "stored": 2.0037406308201047,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.20604853959097563
          },
          "M_CMC": {
            "stored": 0.29,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.29,
            "exact": true,
            "reported": "0.29"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.04161987816465446
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00010198039027185571
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "10"
          }
        },
        {
          "M_F1": {
            "stored": 14.996977178152246,
            "reported": "15.00"
          },
          "M_F2": {
            "stored": 14.999972579246576,
            "reported": "15.00"
          },
          "M_F3": {
            "stored": 15.002967980826039,
            "reported": "15.00"
          },
          "M_F3R": {
            "stored": 14.990986377418348,
            "reported": "14.99"
          },
          "M_Q1": {
            "stored": 0.35355672825186013
          },
          "M_Q2": {
            "stored": 0.333516748041527
          },
          "M_Q3": {
            "stored": 0.38013824495825527
          },
          "M_QM": {
            "stored": 0.3557372404172141,
            "reported": "0.356"
          },
          "M_B": {
            "stored": 0.04662149691672829,
            "reported": "0.047"
          },
          "M_V": {
            "stored": 0.05990812278067568,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00006666666666666667,
            "reported": "0.0001"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.013502554926958194
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00006666666666666667
          },
          "M_URES": {
            "stored": 0.00004018475848894473
          },
          "M_UCAL": {
            "stored": 0.065
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.07505553499465135
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.09998499887483121
          },
          "M_UC": {
            "stored": 0.10089261917687704
          },
          "M_NU": {
            "stored": 6234.530747273912
          },
          "M_K": {
            "stored": 2.0004035506171287,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.20182595363248665
          },
          "M_CMC": {
            "stored": 0.29,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.29,
            "exact": true,
            "reported": "0.29"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.02338711116548106
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00006960204339273701
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.13
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.13
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "15"
          }
        },
        {
          "M_F1": {
            "stored": 19.995929483345424,
            "reported": "20.00"
          },
          "M_F2": {
            "stored": 19.999680183717278,
            "reported": "20.00"
          },
          "M_F3": {
            "stored": 20.003430884100574,
            "reported": "20.00"
          },
          "M_F3R": {
            "stored": 19.988428082636055,
            "reported": "19.99"
          },
          "M_Q1": {
            "stored": 0.47044833166132727
          },
          "M_Q2": {
            "stored": 0.45160630296605914
          },
          "M_Q3": {
            "stored": 0.43277134008164064
          },
          "M_QM": {
            "stored": 0.45160865823634233,
            "reported": "0.452"
          },
          "M_B": {
            "stored": 0.037676991579686625,
            "reported": "0.038"
          },
          "M_V": {
            "stored": 0.05626140509085079,
            "reported": "0.056"
          },
          "M_A": {
            "stored": 0.00005000000000000001,
            "reported": "0.0001"
          },
          "M_CLS": {
            "stored": 0.5,
            "exact": true,
            "reported": "0.5"
          },
          "M_UREP": {
            "stored": 0.010876410679147446
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00005000000000000001
          },
          "M_URES": {
            "stored": 0.00003109126351029606
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.0855295111404721
          },
          "M_NU": {
            "stored": 7648.064891989868
          },
          "M_K": {
            "stored": 2.0003293801474546,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.17108719400393535
          },
          "M_CMC": {
            "stored": 0.29,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.29,
            "exact": true,
            "reported": "0.29"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.018838495900268093
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00005385164807134505
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "20"
          }
        },
        {
          "M_F1": {
            "stored": 24.995621022238517,
            "reported": "25.00"
          },
          "M_F2": {
            "stored": 25.00062196975262,
            "reported": "25.00"
          },
          "M_F3": {
            "stored": 25.005622917273737,
            "reported": "25.01"
          },
          "M_F3R": {
            "stored": 24.985619127231462,
            "reported": "24.99"
          },
          "M_Q1": {
            "stored": 0.537610078349033
          },
          "M_Q2": {
            "stored": 0.5574982511075567
          },
          "M_Q3": {
            "stored": 0.5373874634950063
          },
          "M_QM": {
            "stored": 0.5441652643171987,
            "reported": "0.544"
          },
          "M_B": {
            "stored": 0.020110787612550363,
            "reported": "0.020"
          },
          "M_V": {
            "stored": 0.060009877120845885,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00004,
            "reported": "0.0000"
          },
          "M_CLS": {
            "stored": 1,
            "exact": true,
            "reported": "1"
          },
          "M_UREP": {
            "stored": 0.006666803129616789
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00004
          },
          "M_URES": {
            "stored": 0.00002581988897471612
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.08509669165505634
          },
          "M_NU": {
            "stored": 53089.68857104612
          },
          "M_K": {
            "stored": 2.000049535869583,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.17019759864873246
          },
          "M_CMC": {
            "stored": 0.29,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.29,
            "exact": true,
            "reported": "0.29"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.011547241744555478
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.0000447213595499958
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "25"
          }
        },
        {
          "M_F1": {
            "stored": 29.994069361709613,
            "reported": "29.99"
          },
          "M_F2": {
            "stored": 30.000320546581847,
            "reported": "30.00"
          },
          "M_F3": {
            "stored": 30.006571731444275,
            "reported": "30.01"
          },
          "M_F3R": {
            "stored": 29.981566991935832,
            "reported": "29.98"
          },
          "M_Q1": {
            "stored": 0.7532510362825642
          },
          "M_Q2": {
            "stored": 0.7322570206443452
          },
          "M_Q3": {
            "stored": 0.7445977852964557
          },
          "M_QM": {
            "stored": 0.743368614074455,
            "reported": "0.743"
          },
          "M_B": {
            "stored": 0.02099401563821901,
            "reported": "0.021"
          },
          "M_V": {
            "stored": 0.06251118088431547,
            "reported": "0.063"
          },
          "M_A": {
            "stored": 0.000033333333333333335,
            "reported": "0.0000"
          },
          "M_CLS": {
            "stored": 1,
            "exact": true,
            "reported": "1"
          },
          "M_UREP": {
            "stored": 0.0060915329098181325
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.000033333333333333335
          },
          "M_URES": {
            "stored": 0.00002244334430747129
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.08505355534541223
          },
          "M_NU": {
            "stored": 76013.98586918793
          },
          "M_K": {
            "stored": 2.0000353336449757,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.17011011594295294
          },
          "M_CMC": {
            "stored": 0.29,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.29,
            "exact": true,
            "reported": "0.29"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.010550844495782889
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.00003887301263230201
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "30"
          }
        },
        {
          "M_F1": {
            "stored": 39.99218422511264,
            "reported": "39.99"
          },
          "M_F2": {
            "stored": 39.99968558827141,
            "reported": "40.00"
          },
          "M_F3": {
            "stored": 40.00843717852981,
            "reported": "40.01"
          },
          "M_F3R": {
            "stored": 39.97593127134838,
            "reported": "39.98"
          },
          "M_Q1": {
            "stored": 0.9447240309773292
          },
          "M_Q2": {
            "stored": 0.9507935028371989
          },
          "M_Q3": {
            "stored": 0.9537058890042046
          },
          "M_QM": {
            "stored": 0.9497411409395776,
            "reported": "0.950"
          },
          "M_B": {
            "stored": 0.008981858026875456,
            "reported": "0.009"
          },
          "M_V": {
            "stored": 0.060427493634346956,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.000025000000000000005,
            "reported": "0.0000"
          },
          "M_CLS": {
            "stored": 1,
            "exact": true,
            "reported": "1"
          },
          "M_UREP": {
            "stored": 0.0026456909983600782
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.000025000000000000005
          },
          "M_URES": {
            "stored": 0.000018484227510682363
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.08487638082838754
          },
          "M_NU": {
            "stored": 1000000
          },
          "M_K": {
            "stored": 2.000004943901285,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.1697531812772233
          },
          "M_CMC": {
            "stored": 0.29,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.29,
            "exact": true,
            "reported": "0.29"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.004582471230287283
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.000032015621187164245
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "40"
          }
        },
        {
          "M_F1": {
            "stored": 49.9901677439879,
            "reported": "49.99"
          },
          "M_F2": {
            "stored": 50.000169376884756,
            "reported": "50.00"
          },
          "M_F3": {
            "stored": 50.010171009543654,
            "reported": "50.01"
          },
          "M_F3R": {
            "stored": 49.97016447748073,
            "reported": "49.97"
          },
          "M_Q1": {
            "stored": 1.5999791401145953
          },
          "M_Q2": {
            "stored": 1.5996558273360768
          },
          "M_Q3": {
            "stored": 1.5993326443608995
          },
          "M_QM": {
            "stored": 1.599655870603857,
            "reported": "1.600"
          },
          "M_B": {
            "stored": 0.0006464957536957971,
            "reported": "0.001"
          },
          "M_V": {
            "stored": 0.06000959536474652,
            "reported": "0.060"
          },
          "M_A": {
            "stored": 0.00002,
            "reported": "0.0000"
          },
          "M_CLS": {
            "stored": 2,
            "exact": true,
            "reported": "2"
          },
          "M_UREP": {
            "stored": 0.00018662724996701296
          },
          "M_AZ": {
            "stored": 0.00002
          },
          "M_AF": {
            "stored": 0.00002
          },
          "M_URES": {
            "stored": 0.000016329931618554523
          },
          "M_UCAL": {
            "stored": 0.055
          },
          "M_UTEMP": {
            "stored": 0.0023094010767584954
          },
          "M_UDRIFT": {
            "stored": 0.06350852961085884
          },
          "M_ULIN": {
            "stored": 0.011547005383792516
          },
          "M_USTD": {
            "stored": 0.08483513423104841
          },
          "M_UC": {
            "stored": 0.08483534108139779
          },
          "M_NU": {
            "stored": 1000000
          },
          "M_K": {
            "stored": 2.000004943901285,
            "reported": "2.00"
          },
          "M_U": {
            "stored": 0.16967110158034734
          },
          "M_CMC": {
            "stored": 0.29,
            "exact": true
          },
          "M_REPU": {
            "stored": 0.29,
            "exact": true,
            "reported": "0.29"
          },
          "M_DT": {
            "stored": 0.3999999999999986
          },
          "M_SQ": {
            "stored": 0.0003232478790197235
          },
          "M_HREP": {
            "stored": 1.7320508075688772
          },
          "M_ERES": {
            "stored": 0.000028284271247461902
          },
          "M_MRES": {
            "stored": 1.7320508075688772
          },
          "M_UCERT": {
            "stored": 0.11
          },
          "M_PCAL": {
            "stored": 2
          },
          "M_TDRIFT": {
            "stored": 0.003999999999999986
          },
          "M_STEMP": {
            "stored": 1.7320508075688772
          },
          "M_DSTD": {
            "stored": 0.11
          },
          "M_VDRIFT": {
            "stored": 1.7320508075688772
          },
          "M_LIN": {
            "stored": 0.02
          },
          "M_YLIN": {
            "stored": 1.7320508075688772
          },
          "M_PT": {
            "reported": "50"
          }
        }
      ],
      "summary": {
        "FN": {
          "stored": 50
        },
        "F0": {
          "stored": 0.06
        },
        "F0CLSN": {
          "stored": 1,
          "exact": true
        },
        "WORSTN": {
          "stored": 2,
          "exact": true
        },
        "CLS": {
          "stored": 2,
          "exact": true
        },
        "LLV": {
          "stored": 0.001,
          "deviation": "Not taken from the workbook (Report A77 prints '1 kN'). Owner decision 2026-10-11: r is converted to the reporting unit first; class 2 gives 100 x 0.00001 kN."
        }
      },
      "texts": {
        "MODE": {
          "text": "",
          "deviation": "Both directions ticked: one phrase, on the Tension sentence; Compression is empty (forceIso7500CertificateTemplate.ts:101). The Tension text equals Report G18."
        },
        "RANGE": {
          "text": "Compression: 2-50 kN",
          "deviation": "Report G19 is one cell for both directions ('2-50 kN'); LIMS prints one sentence per direction with its name (Phase 50D2/50D2B)."
        },
        "ENV": {
          "text": "Compression: Temperature 25.5 \u00B1 0.2 \u00B0C",
          "deviation": "Report G27 is one cell for both directions ('Temperature 25.4 +/- 0.4 degC'); LIMS prints one sentence per direction (Phase 50D2/50D2B)."
        },
        "RES": {
          "text": "Machine Resolution, r:   0.01 N",
          "deviation": "Report A76/A164 print '0.01 kN'; LIMS prints the unit as recorded, '0.01 N'."
        },
        "LLV": {
          "text": "The Lower Limit of Verification = r \u00D7 100 = 0.001 kN for class 2",
          "deviation": "Report A77/A165 print '= 1 kN'; LIMS converts r to the reporting unit, '= 0.001 kN' (owner decision 2026-10-11)."
        },
        "FN": {
          "text": "F\u2099 = maximum force of the calibrated range = 50 kN.",
          "deviation": "Report A103/A191 have a second sentence; removed (owner 2026-10-18)."
        },
        "RESID": {
          "text": "Residual force after unloading (mean of machine readings) = 0.02333 kN",
          "deviation": "Report A152/A241 print '(mean of reference readings) = 0.01 kN'; LIMS prints the mean of Z1-Z3 in the reporting unit (Phase 50H1 correction)."
        },
        "F0": {
          "text": "Relative zero error, f\u2080 = 0.0600 % (maximum permissible for class 1 = \u00B10.1 %)  \u2192  Class 1"
        },
        "REV": {
          "text": "Reversibility error, v:  determined from the decreasing-force series (Run 3\u2032); values listed in the table above."
        },
        "WORST": {
          "text": "Worst-case point class (q\u0304, b, v, a) = 2"
        },
        "F0CLS": {
          "text": "Zero error class (f\u2080) = 1"
        },
        "OVERALL": {
          "text": "Overall class of the calibrated range (Compression) = 2"
        },
        "REM": {
          "text": "Remark:  Points within 20\u2013100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information."
        },
        "DFN": {
          "text": "50"
        },
        "DUNIT": {
          "text": "kN",
          "deviation": "UncBudget E4 / E29 print a fixed 'N'; LIMS prints the reporting unit (owner 2026-10-21)."
        },
        "DRES": {
          "text": "0.01 N",
          "deviation": "RawData H13 / H39 print r converted, '0.00001'; LIMS prints r as recorded (owner 2026-10-21)."
        },
        "DDT": {
          "text": "0.4"
        },
        "DTS1": {
          "text": "25.3"
        },
        "DTS2": {
          "text": "25.3"
        },
        "DTS3": {
          "text": "25.4"
        },
        "DTS4": {
          "text": "25.4"
        },
        "DTE1": {
          "text": "25.6"
        },
        "DTE2": {
          "text": "25.6"
        },
        "DTE3": {
          "text": "25.7"
        },
        "DTE4": {
          "text": "25.7"
        },
        "DZ1": {
          "text": "0.02",
          "deviation": "RelErr B44 / B76 print 5 decimals ('0.02000'); LIMS prints as typed (owner 2026-10-21)."
        },
        "DZ2": {
          "text": "0.02",
          "deviation": "RelErr E44 / E76 print 5 decimals; LIMS prints as typed (owner 2026-10-21)."
        },
        "DZ3": {
          "text": "0.03",
          "deviation": "RelErr H44 / H76 print 5 decimals; LIMS prints as typed (owner 2026-10-21)."
        },
        "DF0": {
          "text": "0.060"
        },
        "DF0CLS": {
          "text": "1",
          "deviation": "RelErr D50 / D82 print '1.0'; LIMS prints '1', as on the certificate (owner 2026-10-21)."
        },
        "DWORST": {
          "text": "2",
          "deviation": "RelErr D49 / D81 print '2.0'; LIMS prints '2' (owner 2026-10-21)."
        },
        "DOVERALL": {
          "text": "2",
          "deviation": "RelErr D51 / D83 print '2.0'; LIMS prints '2' (owner 2026-10-21)."
        }
      }
    }
  }
};
