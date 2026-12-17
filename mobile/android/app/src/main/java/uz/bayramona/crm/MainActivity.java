package uz.bayramona.crm;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PaperPlugin.class);
        super.onCreate(savedInstanceState);
        // After the launch theme is replaced: touching the window earlier brings back its title bar.
        EdgeToEdge.enable(this);
    }
}
