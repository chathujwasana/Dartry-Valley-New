import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useAuth } from "../contexts/AuthContext";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

export default function ReportScreen() {
  const { API_BASE, token } = useAuth();

  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [grade, setGrade] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generatingPDF, setGeneratingPDF] = useState(false);

  const fetchRecords = async () => {
    if (!startDate || !endDate) {
      Alert.alert("⚠️ Missing Dates", "Please select both start and end dates.");
      return;
    }

    if (startDate > endDate) {
      Alert.alert("❌ Invalid Date Range", "Start date cannot be after end date.");
      return;
    }

    setLoading(true);
    try {
      const startFormatted = startDate.toISOString().split('T')[0];
      const endFormatted = new Date(endDate);
      endFormatted.setHours(23, 59, 59, 999);
      
      const res = await fetch(
        `${API_BASE}/api/reports?start=${startFormatted}&end=${endFormatted.toISOString()}&grade=${
          grade || ""
        }`,
        {
          headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        }
      );

      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }

      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await res.text();
        throw new Error("Server did not return valid data");
      }

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || "Failed to load records");
      }
      
      setRecords(json.data || []);
      
      if (json.data.length === 0) {
        Alert.alert(
          "📊 No Records Found", 
          `No tea quality records found for:\n\n📅 Period: ${startDate.toDateString()} - ${endDate.toDateString()}\n🏷️ Grade: ${grade || "All"}`,
          [{ text: "OK" }]
        );
      } else {
        Alert.alert(
          "✅ Records Loaded", 
          `Found ${json.data.length} records for:\n\n📅 ${startDate.toDateString()} - ${endDate.toDateString()}\n🏷️ ${grade || "All Grades"}`,
          [{ text: "Great!" }]
        );
      }
    } catch (err) {
      Alert.alert(
        "❌ Error", 
        err.message === "Failed to fetch" 
          ? "Cannot connect to server. Please check your internet connection."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    if (!records.length) {
      Alert.alert(
        "📋 No Records", 
        "Please fetch records first before generating a report.",
        [{ text: "OK" }]
      );
      return;
    }

    setGeneratingPDF(true);
    try {
      Alert.alert(
        "⏳ Generating Report", 
        "Please wait while we prepare your PDF report...",
        [],
        { cancelable: false }
      );

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Tea Quality Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; }
            h1 { color: #2c5530; text-align: center; }
            .header { text-align: center; margin-bottom: 20px; }
            .summary { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #2c5530; color: white; padding: 12px; text-align: left; }
            td { padding: 10px; border-bottom: 1px solid #ddd; }
            tr:nth-child(even) { background-color: #f2f2f2; }
            .confidence-high { color: #28a745; }
            .confidence-medium { color: #ffc107; }
            .confidence-low { color: #dc3545; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🍃 Tea Quality Analysis Report</h1>
            <p><strong>Generated on:</strong> ${new Date().toLocaleString()}</p>
          </div>
          
          <div class="summary">
            <h3>Report Summary</h3>
            <p><strong>Period:</strong> ${startDate.toDateString()} to ${endDate.toDateString()}</p>
            <p><strong>Grade Filter:</strong> ${grade || "All Grades"}</p>
            <p><strong>Total Records:</strong> ${records.length}</p>
          </div>

          <table>
            <tr>
              <th>Date & Time</th>
              <th>Quality Grade</th>
              <th>Confidence</th>
              <th>Probability Breakdown</th>
            </tr>
            ${records
              .map(
                (r) => `
                  <tr>
                    <td>${new Date(r.createdAt).toLocaleString()}</td>
                    <td><strong>${r.label}</strong></td>
                    <td class="confidence-${r.confidence > 0.7 ? 'high' : r.confidence > 0.5 ? 'medium' : 'low'}">
                      ${(r.confidence * 100).toFixed(1)}%
                    </td>
                    <td>
                      ${r.probabilities
                        .map(
                          (p) =>
                            `${p.label}: ${(p.score * 100).toFixed(1)}%`
                        )
                        .join(" | ")}
                    </td>
                  </tr>`
              )
              .join("")}
          </table>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      
      await Sharing.shareAsync(uri, {
        dialogTitle: 'Share Tea Quality Report',
        UTI: '.pdf',
        mimeType: 'application/pdf'
      });
      
      Alert.alert(
        "✅ Report Generated Successfully!", 
        `Your tea quality report is ready!\n\n📊 ${records.length} records exported\n📅 ${startDate.toDateString()} - ${endDate.toDateString()}\n🏷️ ${grade || "All Grades"}\n\nThe PDF has been saved and is ready to share.`,
        [{ text: "🎉 Excellent!", onPress: () => console.log("User acknowledged success") }]
      );
      
    } catch (error) {
      console.error("PDF generation error:", error);
      Alert.alert(
        "❌ Report Generation Failed", 
        "We couldn't generate your PDF report. Please try again.\n\nIf the problem continues, check your storage permissions.",
        [{ text: "Try Again" }]
      );
    } finally {
      setGeneratingPDF(false);
    }
  };

  const clearFilters = () => {
    setStartDate(new Date());
    setEndDate(new Date());
    setGrade(null);
    setRecords([]);
    Alert.alert("♻️ Filters Cleared", "All filters have been reset to default.");
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>📊 Generate Quality Report</Text>

      {/* Date Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📅 Select Date Range</Text>
        
        <Text style={styles.label}>Start Date</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowStartPicker(true)}
        >
          <Text>{startDate.toDateString()}</Text>
        </TouchableOpacity>
        {showStartPicker && (
          <DateTimePicker
            value={startDate}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(event, selectedDate) => {
              setShowStartPicker(false);
              if (selectedDate) setStartDate(selectedDate);
            }}
          />
        )}

        <Text style={styles.label}>End Date</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowEndPicker(true)}
        >
          <Text>{endDate.toDateString()}</Text>
        </TouchableOpacity>
        {showEndPicker && (
          <DateTimePicker
            value={endDate}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(event, selectedDate) => {
              setShowEndPicker(false);
              if (selectedDate) setEndDate(selectedDate);
            }}
          />
        )}
      </View>

      {/* Grade Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🏷️ Filter by Quality Grade</Text>
        <View style={styles.gradeRow}>
          {["Best", "Below Best", "Poor"].map((g) => (
            <TouchableOpacity
              key={g}
              style={[
                styles.gradeButton,
                grade === g && styles.gradeButtonSelected,
              ]}
              onPress={() => setGrade(g === grade ? null : g)}
            >
              <Text style={styles.gradeButtonText}>
                {g} {grade === g && "✓"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.gradeHint}>
          {grade ? `Filtering by: ${grade}` : "Showing all grades"}
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.section}>
        <TouchableOpacity 
          style={[styles.fetchButton, loading && styles.buttonDisabled]} 
          onPress={fetchRecords}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>🔍 Fetch Records</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.downloadButton, (!records.length || generatingPDF) && styles.buttonDisabled]} 
          onPress={downloadPDF}
          disabled={!records.length || generatingPDF}
        >
          {generatingPDF ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>📥 Download PDF Report</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.clearButton}
          onPress={clearFilters}
        >
          <Text style={styles.clearButtonText}>♻️ Clear Filters</Text>
        </TouchableOpacity>
      </View>

      {/* Results Summary */}
      {records.length > 0 && (
        <View style={styles.resultsSection}>
          <Text style={styles.resultsTitle}>
            📋 Results: {records.length} record{records.length !== 1 ? 's' : ''} found
          </Text>
          <Text style={styles.resultsSubtitle}>
            Period: {startDate.toDateString()} - {endDate.toDateString()}
            {grade && ` | Grade: ${grade}`}
          </Text>
        </View>
      )}

      {/* Records List */}
      {records.map((r) => (
        <View key={r._id} style={styles.record}>
          <Text style={styles.recordDate}>
            {new Date(r.createdAt).toLocaleString()}
          </Text>
          <View style={styles.recordMain}>
            <Text style={[
              styles.recordLabel,
              r.label === "Best" && styles.labelBest,
              r.label === "Below Best" && styles.labelBelowBest,
              r.label === "Poor" && styles.labelPoor
            ]}>
              {r.label}
            </Text>
            <Text style={styles.recordConfidence}>
              {(r.confidence * 100).toFixed(1)}% confident
            </Text>
          </View>
          <View style={styles.probabilities}>
            {r.probabilities?.map((p, i) => (
              <Text key={i} style={styles.probabilityText}>
                {p.label}: {(p.score * 100).toFixed(1)}%
              </Text>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f5f5f5' },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 20, textAlign: 'center', color: '#2c5530' },
  
  section: { backgroundColor: 'white', padding: 16, borderRadius: 12, marginBottom: 16, elevation: 2 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 12, color: '#2c5530' },
  
  label: { fontSize: 14, fontWeight: '500', marginBottom: 4, color: '#374151' },
  dateButton: {
    padding: 14,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    backgroundColor: '#f9fafb'
  },
  
  gradeRow: {
    flexDirection: "row",
    marginVertical: 8,
    justifyContent: "space-between",
  },
  gradeButton: { 
    padding: 12, 
    backgroundColor: "#9ca3af", 
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center'
  },
  gradeButtonSelected: { backgroundColor: "#16a34a" },
  gradeButtonText: { color: "white", fontWeight: '500' },
  gradeHint: { fontSize: 12, color: '#6b7280', marginTop: 8, textAlign: 'center' },
  
  fetchButton: {
    marginVertical: 8,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#2563eb",
    alignItems: "center",
  },
  downloadButton: {
    marginVertical: 8,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#16a34a",
    alignItems: "center",
  },
  clearButton: {
    marginVertical: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    borderWidth: 1,
    borderColor: '#e5e7eb'
  },
  buttonDisabled: {
    backgroundColor: '#9ca3af',
    opacity: 0.7
  },
  buttonText: { color: "white", fontWeight: '600', fontSize: 16 },
  clearButtonText: { color: "#6b7280", fontWeight: '500' },
  
  resultsSection: { 
    backgroundColor: '#dbeafe', 
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb'
  },
  resultsTitle: { fontSize: 18, fontWeight: '600', color: '#1e40af', marginBottom: 4 },
  resultsSubtitle: { fontSize: 14, color: '#4b5563' },
  
  record: {
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    marginBottom: 12,
    elevation: 1
  },
  recordDate: { fontSize: 12, color: '#6b7280', marginBottom: 8 },
  recordMain: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  recordLabel: { fontSize: 16, fontWeight: '600' },
  labelBest: { color: '#16a34a' },
  labelBelowBest: { color: '#ca8a04' },
  labelPoor: { color: '#dc2626' },
  recordConfidence: { fontSize: 14, color: '#6b7280' },
  probabilities: { flexDirection: 'row', flexWrap: 'wrap' },
  probabilityText: { 
    fontSize: 12, 
    color: '#4b5563', 
    marginRight: 12,
    marginBottom: 4,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12
  }
});