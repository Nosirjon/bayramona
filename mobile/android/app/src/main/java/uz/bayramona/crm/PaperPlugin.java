package uz.bayramona.crm;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Small things Capacitor has no call for. Colours the area behind the status and navigation bars, so it follows the CRM's own light or dark theme,
 * and opens the phone's notification settings.
 */
@CapacitorPlugin(name = "Paper")
public class PaperPlugin extends Plugin {

    /** The phone's own page with this app's notifications. */
    @PluginMethod
    public void notificationSettings(PluginCall call) {
        String name = getContext().getPackageName();
        Intent intent = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, name)
            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", name, null));
        getActivity().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void set(PluginCall call) {
        int color = Color.parseColor(call.getString("color", "#fffdfb"));
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().getDecorView().setBackgroundColor(color);
            call.resolve();
        });
    }
}