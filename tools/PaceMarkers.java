import ghidra.app.script.GhidraScript;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;

// Record byte offsets in the original UTF-8 web resource, without executing it.
public class PaceMarkers extends GhidraScript {
    public void run() throws Exception {
        var memory = currentProgram.getMemory();
        try (var report = new PrintWriter(getScriptArgs()[0], "UTF-8")) {
            report.println(currentProgram.getExecutableSHA256());
            for (String token : new String[]{"CalculerVitesse", "CalculerTempsPassage", "Math.floor", "toFixed(2)", "3.6", "3600", "parseFloat"}) {
                var cursor = currentProgram.getMinAddress();
                while (cursor != null) {
                    var found = memory.findBytes(cursor, token.getBytes(StandardCharsets.UTF_8), null, true, monitor);
                    if (found == null) break;
                    report.println(found + " " + token);
                    cursor = found.next();
                }
            }
        }
    }
}
